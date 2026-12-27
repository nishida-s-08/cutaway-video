# cutaway-video

**「これ、どうなってるの？」と1文で聞くと、断面を見せる3Dの解説動画ができるスキルです。**

![南京錠・モカポット・ファスナー・オルゴールの動画。それぞれ中が見える形に開き、字幕が付く](media/four.webp)

[**ブラウザで4つの断面を開く**](https://nishida-s-08.github.io/cutaway-video/ja/)（スクロールすると中が見えます）

Claude Code など、`SKILL.md` を読むエージェントで使えます。しくみを調べて、台詞を5行書き、物をコードで組み立て、自分で画面を見ながら直して、声と字幕の付いた縦の動画に書き出します。

- **Blender も、3Dモデルや画像の素材も、APIキーも使いません。** 上の動画は全部 three.js のコードです。必要なのは Node と ffmpeg と Chrome だけです
- **写真のような絵になります。** 1コマを48回、光とレンズと時刻を少しずつ動かして描き、平均しています。この部分は [long-exposure](https://github.com/nishida-s-08/long-exposure) として別に公開しています（[さわれるデモ](https://nishida-s-08.github.io/long-exposure/)）
- **部品がちゃんとかみ合います。** どこが触れて、どれだけ動くかを数字で決めてから作らせています。ファスナーは、左右の歯が重ならないことをプログラムで確かめました

## 入れ方

```sh
npx skills add nishida-s-08/cutaway-video
```

Claude Code の中で入れる場合：

```
/plugin marketplace add nishida-s-08/cutaway-video
/plugin install cutaway-video@cutaway-video
```

フォルダを自分で写す場合：

```sh
git clone https://github.com/nishida-s-08/cutaway-video
cp -R cutaway-video/skills/cutaway-video ~/.claude/skills/
```

あとは聞くだけです。

> ボールペンのノックは、なぜ出たり引っ込んだりするの？ 断面の動画にして

日本語で聞けば、台詞も字幕も日本語になります。

## 使う前に知っておくこと

- モカポット・ファスナー・オルゴールは、このスキルと質問1つを渡し、「自分の画面を厳しく見て直すこと」と伝えただけの Claude Code が作りました。1本12〜15分、画面を見て直すのを5〜7回くり返しています。そのあと、困ったと報告された所をスキルに反映し、新しい版で描き直しました
- 20秒の動画（1080x1920）の書き出しに、M1 Pro で2〜4分かかります
- 声は macOS の `say` です。声を入れたまま公開するときは、Apple の利用条件を確かめてください。`--voice none` で声なしにできます。macOS 以外では字幕だけになります
- しくみの説明がまちがうこともあります。自信のない点は最後に一覧で出すので、確かめてから使ってください
- 向いているのは、動く部品のある道具や機械です。人・動物・風景には向きません

エージェントを使わずに見本を動かす手順は [英語の説明](README.md#try-an-example-without-an-agent) にあります。MIT ライセンスです。

公開しているページでは、訪問数を [GoatCounter](https://www.goatcounter.com/) で数えています。送るのはページの場所と題名、どのサイトから来たか、画面の幅だけで、Cookie は使いません。ご自分で置いたページは数えません。
