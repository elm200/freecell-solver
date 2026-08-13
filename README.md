# フリーセル ソルバー

fc-solve形式の盤面テキストを貼り付けると、js-fc-solve(Freecell Solverのビルド済みWASM版)で解いて、手順を「移動元+移動先」の2文字で表す[Standard FreeCell Notation](http://www.solitairelaboratory.com/solutioncatalog.html)(例: `83`。Andrey Tsouladzeが考案し、FreeCellの解答共有で広く使われている表記法)で表示するWebページ。

**デモ**: https://freecell-solver.vercel.app

<img src="docs/screenshot.png" alt="フリーセル ソルバー スクリーンショット" width="480">

## 主な機能

- fc-solve形式(`Foundations:` / `Freecells:` / `:`区切りの各列)のテキストを貼り付けて「解く」を押すと、解を`83`のような2文字表記の手順列として表示する
- Microsoft FreeCell形式の盤面番号(1〜)を入力して「盤面を生成」を押すと、対応する盤面のfc-solve形式テキストを自動生成できる(js-fc-solve自身の「Deal Finder」機能を使用)
- 手順の詳細(js-fc-solveが出す英語の手順文)を折りたたみで表示
- 複数枚の連続列移動をフリーセル・空き列経由の1枚ずつの操作に展開した「展開版の手順」を表示(実際のゲーム画面ではアプリによって連続列を一括で動かせないことがあるため)
- 「手順を1手ずつ確認」: 展開版の手順をプルダウンまたは前後ボタンで1手ずつ移動でき、選んだ手を打つ直前の盤面をfc-solve形式で確認できる
- 解けない・反復回数の上限に達した盤面ではエラーメッセージを表示(WASMのメモリ枯渇によるクラッシュを避けるため、js-fc-solve側の反復上限を検知して打ち切る)

## 技術スタック

- 素のHTML / CSS / JavaScript(ビルドステップなし、フレームワーク不使用)
- [js-fc-solve](https://fc-solve.shlomifish.org/js-fc-solve/)(Freecell SolverをEmscriptenでWebAssemblyにビルドしたもの)を`public/vendor/js-fc-solve/`にベンダリング
- [RequireJS](https://requirejs.org/)(js-fc-solveのAMDモジュール群を読み込むため)
- Vercel(静的サイトとしてホスティング)

## セットアップ

ビルドステップは無いので、`public/`ディレクトリを何らかの静的HTTPサーバーで配信するだけでよい。`.wasm`ファイルを`fetch`するため、`file://`で直接開くとブロックされる可能性がある。

```bash
npx serve public
# または
python3 -m http.server 8000 --directory public
```

## デプロイ手順

Vercelプロジェクトは`public/`ディレクトリ自体をルートとしてリンクしている(ビルド不要の静的サイトのため`vercel.json`等の追加設定は無し)。

```bash
vercel --prod --cwd public
```

## 使い方

1. トップの「盤面(fc-solve形式)」欄に盤面テキストを貼り付けるか、下の「Microsoft FreeCell形式の盤面番号から生成」欄に番号を入力して「盤面を生成」を押す
2. 「解く」を押すと手順が表示される
3. 「手順の詳細」「展開版の手順」「展開版の詳細」はそれぞれ折りたたみを開くと詳細が見られる
4. 「手順を1手ずつ確認」でプルダウンや前後ボタンを使い、任意の手を打つ直前の盤面を確認しながら実際のゲームで手を進められる

## License

MIT
