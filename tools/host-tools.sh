#!/bin/sh
# SPDX-License-Identifier: GPL-3.0-only
# Build the same package tools on a Linux runner or offline from verified inputs.
set -eu
dest=$1
mkdir -p "$dest"
cd "$dest"
fetch() {
    if [ ! -f "$1" ]; then
        curl --fail --location --retry 3 --proto '=https' --proto-redir '=https' \
            "https://sources.openwrt.org/$1" -o "$1"
    fi
    echo "$2  $1" | sha256sum -c -
}
fetch apk-3.0.5.tar.zst bdb70571302d4baeafd4558522a49ce4c834c2acb51b954a19a3eea7f20b01b7
fetch usign-2020.05.23~f1f65026.tar.zst 3157ad9e0ebe0512644fbd00191d97a91809f03c3deca67200845a5d07aa721f
tar --zstd -xf apk-3.0.5.tar.zst
mkdir -p usign-src
tar --zstd -xf usign-2020.05.23~f1f65026.tar.zst --strip-components=1 -C usign-src
VERSION=3.0.5 meson setup build-apk apk-3.0.5 -Ddefault_library=static -Dcrypto_backend=openssl \
    -Ddocs=disabled -Dhelp=disabled -Dlua=disabled -Dpython=disabled -Dtests=disabled -Dzstd=disabled
ninja -C build-apk src/apk
cmake -S usign-src -B build-usign -DCMAKE_POLICY_VERSION_MINIMUM=3.5
cmake --build build-usign
install -m755 build-apk/src/apk build-usign/usign .
./apk --version
