---
title: SSH 隧道：把内网服务拉到手边
description: 服务器上的服务只监听 127.0.0.1，外面访问不到？用 SSH 的 -L / -R / -D 把内网服务拉到手边，长期运行再交给 systemd。
date: 2026-12-20
category: 笔记
tags: [SSH, 网络, 运维]
featured: false
---

平时会碰到这种情况：服务器上的服务只监听 `127.0.0.1`，外面访问不到；或者一台机器只开了 SSH 端口，里面的网页拿不出来。SSH 隧道就是干这个的。

## 最常用：-L

```sh
ssh -L 18002:127.0.0.1:8002 root@example.com
```

意思是在本机开一个 `18002`，访问它就等于访问 `example.com` 的 `8002`。

```text
本机 127.0.0.1:18002
        │
        ▼
   SSH 加密连接
        │
        ▼
example.com 上的 127.0.0.1:8002
```

命令跑着，别关终端。然后浏览器打开 `http://127.0.0.1:18002`。

中间那个 `127.0.0.1` 是站在 `example.com` 的角度看的。如果服务在它内网的另一台机器上，就写那台的 IP，比如 `-L 18002:192.168.1.10:8002`。

## 不想占着终端

加 `-N` 和 `-f`：

```sh
ssh -fNT -L 18002:127.0.0.1:8002 root@example.com
```

`-N` 表示不执行远程命令，`-T` 表示不分配终端，`-f` 表示认证后转到后台。

关掉：

```sh
pkill -f 'ssh -fNT -L 18002'
```

## 几个常用参数

```sh
ssh -NT \
  -i ~/.ssh/id_ed25519 \
  -o ServerAliveInterval=30 \
  -o ExitOnForwardFailure=yes \
  -L 18002:127.0.0.1:8002 \
  root@example.com
```

- `-i` 指定密钥
- `ServerAliveInterval=30` 每 30 秒发个包，防止空闲被断
- `ExitOnForwardFailure=yes` 端口占用时直接退出，不然会出现“命令在跑但没转发”的情况

## 长期跑：systemd

临时用 `-f` 可以，服务器一重启就没了。要长期跑，写个 systemd 服务。

`/etc/systemd/system/ssh-tunnel.service`：

```ini
[Unit]
Description=SSH tunnel
After=network-online.target
Wants=network-online.target

[Service]
ExecStart=/usr/bin/ssh -NT \
  -i /root/.ssh/tunnel_key \
  -o IdentitiesOnly=yes \
  -o BatchMode=yes \
  -o StrictHostKeyChecking=accept-new \
  -o ServerAliveInterval=30 \
  -o ServerAliveCountMax=3 \
  -o ExitOnForwardFailure=yes \
  -L 127.0.0.1:18002:127.0.0.1:8002 \
  -p 2222 root@example.com
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

然后：

```sh
systemctl daemon-reload
systemctl enable --now ssh-tunnel
systemctl status ssh-tunnel
```

几个坑：

- 不要在 systemd 里用 `-f`，SSH 转到后台，systemd 会以为进程退出了
- 一定要加 `BatchMode=yes`，不然启动时等密码输入，卡住
- 密钥提前配好，先手动 ssh 一次确认能通

## 把隧道放到公网

隧道跑在公网服务器上，但只想自己访问，绑定 `127.0.0.1` 就行，然后本机再 `ssh -L` 一次。

想让别人访问，前面加个 Nginx：

```nginx
server {
    listen 80;
    server_name app.example.com;

    location / {
        proxy_pass http://127.0.0.1:18002;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

不要直接把 `-L` 绑到 `0.0.0.0` 然后裸奔，除非你清楚后果。

## 反向：-R

`-L` 是把远程服务拉到本地，`-R` 是把本地服务推到远程。

```sh
ssh -R 8080:127.0.0.1:3000 root@example.com
```

这样访问 `example.com:8080` 就是访问你本机的 `3000`。

默认只有 `example.com` 自己能访问 `8080`。要让外面访问，服务端 `/etc/ssh/sshd_config` 加：

```conf
GatewayPorts clientspecified
```

然后：

```sh
ssh -R 0.0.0.0:8080:127.0.0.1:3000 root@example.com
```

改完重启 sshd。

## 代理：-D

```sh
ssh -D 1080 -N root@example.com
```

浏览器设置 SOCKS5 `127.0.0.1:1080`，流量就从服务器走。注意是 SOCKS5，不是 HTTP 代理。

## 出问题看这里

**connection refused**

隧道通了，但对面端口没服务。去服务器上 `curl 127.0.0.1:8002` 看看。

**Permission denied (publickey)**

公钥没加上，或者权限不对。`~/.ssh` 是 700，`authorized_keys` 是 600。

**Address already in use**

本地端口被占了。`ss -ltnp | grep 18002` 看一下，换个端口。

**命令在跑但访问不了**

加 `-v` 看日志，或者检查目标地址是不是写错了。`127.0.0.1` 是相对 SSH 服务器来说的。

## 平时够用的一条

```sh
ssh -L 18002:127.0.0.1:8002 user@host
```

需要长期跑就套 systemd，加 `Restart=always`。别的都是在这个基础上加参数。
