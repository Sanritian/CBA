---
title: SSH 隧道，一篇就够
description: 把你电脑上的端口接到服务器端口，用 ssh -L 访问只监听 127.0.0.1 的内网服务；长期运行交给 systemd，顺便了解 -R 和 -D。
date: 2026-12-20
category: 笔记
tags: [SSH, 隧道, 运维]
featured: false
---

## 它是干嘛的

服务器上跑了个网页，但只允许服务器自己访问。你在自己电脑上打不开。

SSH 隧道就是搭根管子：把你电脑上的一个端口，接到服务器上的那个端口。之后你访问自己电脑的端口，实际看到的是服务器上的网页。

## 最简单的用法

```sh
ssh -L 18002:127.0.0.1:8002 root@example.com
```

这行命令从左往右读：

- `18002`：你电脑上开的端口
- `127.0.0.1:8002`：服务器要连的地址和端口
- `root@example.com`：你平时 ssh 登录的服务器

跑完这行，终端会停住，别关。然后浏览器打开：

```text
http://127.0.0.1:18002
```

看到的就是服务器上 `8002` 的服务。

## 中间那个地址写谁

写服务器能访问到的地址。

- 服务就在服务器本机：写 `127.0.0.1`
- 服务在服务器内网的另一台机器：写那台的 IP，比如 `192.168.1.10`

很多人在这里写自己电脑的 `127.0.0.1`，然后连不上。这个地址是站在服务器的角度看的。

## 不想一直开着终端

加三个字母：

```sh
ssh -fNT -L 18002:127.0.0.1:8002 root@example.com
```

`-f` 是转到后台，`-N` 是不执行远程命令，`-T` 是不分配终端。终端可以关，隧道还在。

要关掉：

```sh
pkill -f 'ssh -fNT -L 18002'
```

## 让它一直跑

后台跑的命令，服务器一重启就没了。用 systemd 管起来。

新建 `/etc/systemd/system/ssh-tunnel.service`，把里面的地址和端口换成你的：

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
  -o ServerAliveInterval=30 \
  -o ExitOnForwardFailure=yes \
  -L 127.0.0.1:18002:127.0.0.1:8002 \
  root@example.com
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

然后：

```sh
systemctl daemon-reload
systemctl enable --now ssh-tunnel
```

就这两条。之后开机会自己启动，断了会自己重连。

有两个地方别写错：

- 不要加 `-f`，systemd 会以为程序已经退出
- 加上 `BatchMode=yes`，不然启动时卡在输入密码

## 出问题了先看这三个

**connection refused**

隧道是通的，但服务器那个端口没服务。去服务器上执行 `curl 127.0.0.1:8002` 看看。

**Permission denied (publickey)**

公钥没配好。检查 `~/.ssh` 权限是 700，`~/.ssh/authorized_keys` 是 600。

**Address already in use**

你电脑上的端口被占了。换个数字，比如把 `18002` 改成 `18003`。

## 另外两种，知道就行

`-R` 反过来，把本机服务推到服务器上：

```sh
ssh -R 8080:127.0.0.1:3000 root@example.com
```

访问 `example.com:8080` 就是访问你电脑的 `3000`。

`-D` 把服务器当代理：

```sh
ssh -D 1080 -N root@example.com
```

浏览器里填 SOCKS5 `127.0.0.1:1080`，流量就从服务器走。

## 记住这一条

```sh
ssh -L 18002:127.0.0.1:8002 user@host
```

大部分时候这就够了。需要长期跑，再套上面的 systemd。
