# ネットワークの基礎

教室の機器同士をつなぐ場面と、ブラウザでWebサイトを開く場面を例に、ネットワークの用語を整理します。

## LANと接続機器

LAN（Local Area Network）は、家庭や学校の建物内など、限られた範囲にある機器を接続するネットワークです。有線LANではケーブルを使い、無線LANでは電波を使います。無線LANのアクセスポイント（access point）は、無線端末をLANにつなぐ機器です。

ルータ（router）は、異なるネットワーク間でデータを中継する機器です。家庭用の機器には、無線LANアクセスポイントとルータの両方の機能を備えるものもあります。

## Webサイトを開くとき

IPアドレス（Internet Protocol address）は、通信先を指定するために使う住所に相当します。ドメイン名（domain name）は、Webサイトなどの通信先を文字で表す名前です。DNS（Domain Name System）は、ドメイン名に対応するIPアドレスなどの情報を検索する仕組みです。

URL（Uniform Resource Locator）は、通信方式、接続先、ページの場所などを含む指定です。例えば https://library.example/catalog では、https が通信方式、library.example が接続先、/catalog がページの場所です。

HTTPS（HTTP over TLS）は、ブラウザとWebサーバ間で送受信する内容を暗号化し、改ざんの検出にも役立ちます。通信が暗号化されていても、サイトの掲載内容そのものが正しいとは限りません。
