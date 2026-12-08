# Go 教材 全テーマ監査記録（2026-12）

Go by Tests の全テーマについて、`src/data/lessons.ts` のメタデータ（`title` / `oneLine` / `checks` / `note` / `outcome` / `version` / `testName`）と、`examples/` 配下の Go ソース・テストを突き合わせ、技術的な正確性を監査した。

監査日は 2026-12-08。監査基準は Go 1.22 の言語仕様（[The Go Programming Language Specification](https://go.dev/ref/spec)）と標準ライブラリのドキュメント（pkg.go.dev）とし、仕様保証・実装依存・バージョン依存・実行時のpanicを区別して確認した。実行環境は `go version go1.27.4 windows/amd64`、`go.mod` は `go 1.22`、テストは `go test ./...`。

対象は **37テーマ**。依頼時の想定は「38テーマ」だったが、リポジトリの実データ（`src/data/lessons.ts` の37件）・`README.md`・`LEARNING_PATH.md`・件数検査スクリプト・CI はいずれも37テーマで一致しているため、実データの37テーマを監査対象とした。

## 判定の凡例

- **問題なし**: 主張・表示・テストの期待値が仕様および実装と一致している
- **修正済み**: 誤りまたは不正確な表現があり、教材データを修正した
- **未解決**: 仕様または実装を確認できず、判断を保留した

Go のテストコード自体に誤りは見つかっていない。修正はすべて `lessons.ts` のメタデータ（表示文言・`testName`）に対して行った。

## サマリ

| 対象テーマ | 問題なし | 修正済み | 未解決 |
| --- | --- | --- | --- |
| 37 | 30 | 7 | 0 |

主な修正:

1. `string/utf8-length` — `oneLine` の「GoのstringはUTF-8バイト列」を「Goのstringはバイト列」に修正した。仕様上 string は任意のバイト列（"a sequence of bytes"）であり、UTF-8 なのは文字列リテラルと `range` の復号の前提である。
2. `string/builder-copy` — `title` が「書き込み後にコピーするとpanic」で、コピーした時点でpanicするように読めた。panic はコピーした Builder を**使ったとき**に起き（`strings.Builder` の "Do not copy a non-zero Builder"）、zero 値のコピーはpanicしないため、「書き込み後に値をコピーして使うとpanic」に修正した。
3. `interface/slice-comparison` — `oneLine` の「動的な値がsliceなら==の評価時にpanic」は過剰な一般化だった。interface 同士の比較がpanicするのは**両方の動的型が同一で、その型が比較不能な場合**のみで、動的型が異なれば `false` になる（実測で確認）。条件付きの正確な表現に修正した。
4. `encoding/json-unknown-fields` — `outcome` のエラー表記 `error: unknown field "role"` を、実際の文字列 `error: json: unknown field "role"` に修正した（`json:` 接頭辞の欠落）。
5. `testName` の大小文字3件 — サイトは `Test {testName}` と表示するため、`testName` は実関数名の `Test` 以降と一致している必要がある。`slice/nil-vs-empty`（`NilSlice…`）、`methods/value-vs-pointer-receiver`（`ValueReceiver…`）、`channel/buffered-send`（`BufferedChannel…`）を実関数名に合わせた。

補足: 1ファイルに2つのテスト関数を持つものがある（`examples/slice/nil_test.go` の `TestNilSliceだけがnilと比較してtrueになる`、`examples/deferflow/defer_test.go` の `TestDeferは後に登録した関数からLIFO順に実行される`）。`testName` は代表の1つを指し、もう一方は `checks` で説明しているため、未対応のメタデータや孤児テストはない。

## バージョン表記の扱い

全37テーマの `version` は `"Go 1.22+"` で、これはレッスン固有のAPI導入バージョンではなく、モジュールの基準バージョン（`go.mod` の `go 1.22`、README の「必要条件 Go 1.22 以上」）を示すバッジである。

個別の最低バージョンで見ると、`errors.Join` と `context.WithCancelCause` は Go 1.20、`slices.Clone` と `sync.OnceValues`（`sync/once-panic` の `note` で言及）は Go 1.21、range-over-int と per-iteration loop variable（`concurrency/go122-range-goroutine`）は Go 1.22 が導入バージョンになる。

Go 1.22 で動かなくなるテーマは無く、逆に loop variable と range-over-int の2テーマは 1.22 が必須である。バッジを個別の最低バージョンへ揃えると大半が「Go 1.0+」になり、モジュール基準を示す表示としての意味が壊れるため、今回は変更しない（過大だが誤りではない）。レッスン固有の最低バージョンを示したくなった場合は、`version` とは別のフィールドに分離するのが望ましい。

## テーマ別の確認結果

| # | テーマ（slug） | 判定 | 根拠 | 確認内容・修正点 |
| --- | --- | --- | --- | --- |
| 1 | string/utf8-length | 修正済み | [Spec: String types](https://go.dev/ref/spec#String_types) | string は任意のバイト列で、UTF-8 なのはリテラルと `range` の復号。`len("Go🐹")`=6・rune数3はテストと一致。`oneLine` の「UTF-8バイト列」を「バイト列」に修正 |
| 2 | string/range-byte-index | 問題なし | [Spec: For statements](https://go.dev/ref/spec#For_statements) | string の `range` の index はバイトオフセット（"A🐹B" → 0, 1, 5）。テストは関数内で `range` し index を assert している |
| 3 | slice/append-backing-array | 問題なし | [Spec: Appending and copying slices](https://go.dev/ref/spec#Appending_and_copying_slices) | 容量2→3の `append` は underlying array を再利用。追加要素が `values[:3]` から見え、先頭アドレスも一致することを assert |
| 4 | slice/nil-vs-empty | 修正済み | [json.Marshal](https://pkg.go.dev/encoding/json#Marshal) | nil slice は `null`、空 slice は `[]`（Marshal のドキュメントどおり）。`testName` が実関数 `TestNilSlice…` と大小文字不一致のため修正 |
| 5 | map/zero-value-lookup | 問題なし | [Spec: Map types](https://go.dev/ref/spec#Map_types) | 未登録キーは要素型のゼロ値 `(0, false)`、登録済みの0は `(0, true)` でカンマokが区別できる |
| 6 | interface/typed-nil | 問題なし | [Spec: Interface types](https://go.dev/ref/spec#Interface_types) | 動的型 `*bytes.Buffer` を持つ interface は nil と等しくならない。テストの `IsNilReader` は `false` |
| 7 | errors/wrap-and-is | 問題なし | [fmt.Errorf](https://pkg.go.dev/fmt#Errorf) / [errors.Is](https://pkg.go.dev/errors#Is) | `%w` は Unwrap 連鎖を作り、直接比較は `false`、`errors.Is` は `true` |
| 8 | defer/evaluation-and-order | 問題なし | [Spec: Defer statements](https://go.dev/ref/spec#Defer_statements) | `defer` の引数は登録時に評価され（`label`="before"）、実行は LIFO（`[2 1]`）。named return を defer が更新する点も一致 |
| 9 | context/cancel | 問題なし | [context.WithCancel](https://pkg.go.dev/context#WithCancel) | `cancel()` で Done が閉じ、`Err()` は `context.Canceled` |
| 10 | channel/closed-receive | 問題なし | [Spec: Receive operator](https://go.dev/ref/spec#Receive_operator) | close 後も受信は直ちに返り、バッファの7を読み切った後の受信は `(0, false)` |
| 11 | time/equal-vs-operator | 問題なし | [time.Time](https://pkg.go.dev/time#Time) | `==` は instant に加えて Location と monotonic clock も比較する。同一 instant・別 Location で `==` は `false`、`Equal` は `true` |
| 12 | encoding/json-omitempty | 問題なし | [json.Marshal](https://pkg.go.dev/encoding/json#Marshal) | `omitempty` は `false` / `0` / `nil` / 長さ0の配列・slice・map・string を省略。Count 0 で消え、1 で出力される |
| 13 | concurrency/go122-range-goroutine | 問題なし | [Go 1.22 Release Notes](https://go.dev/doc/go1.22) | range-over-int と per-iteration loop variable は Go 1.22 の変更で、`go.mod` の `go 1.22` で成立。`[0 1 2]` を sort して assert |
| 14 | string/builder-copy | 修正済み | [strings.Builder](https://pkg.go.dev/strings#Builder) | "Do not copy a non-zero Builder"。panic はコピーした Builder の**使用時**に起き、zero 値のコピーはpanicしないため `title` を「書き込み後に値をコピーして使うとpanic」に修正 |
| 15 | string/byte-conversion-copy | 問題なし | [Spec: Conversions](https://go.dev/ref/spec#Conversions) | `string` → `[]byte` の変換はコピーを作る。先頭バイトを変更しても元の string は `"go"` のまま |
| 16 | map/nil-map-write | 問題なし | [Spec: Map types](https://go.dev/ref/spec#Map_types) | nil map の読み取りはゼロ値、書き込みは run-time panic（"assignment to entry in nil map"） |
| 17 | slice/clone | 問題なし | [slices.Clone](https://pkg.go.dev/slices#Clone) | `slices.Clone` は浅いコピーで元 slice と独立（Go 1.21 導入）。`cloned[0] = 99` でも `original[0] == 1` |
| 18 | interface/slice-comparison | 修正済み | [Spec: Comparison operators](https://go.dev/ref/spec#Comparison_operators) | interface 同士の `==` がpanicするのは両方の動的型が同一で比較不能な場合のみ。動的型が異なれば `false`（実測）。`oneLine` を条件付きの表現に修正 |
| 19 | errors/join | 問題なし | [errors.Join](https://pkg.go.dev/errors#Join) | `Join` は複数の error を wrap し、`errors.Is` で各要素を検出できる（Go 1.20 導入）。両方 `true` |
| 20 | errors/as | 問題なし | [errors.As](https://pkg.go.dev/errors#As) | `errors.As(err, &target)` と `*FieldError` のポインタを渡す正しい形で、ラップされた原因を取り出せる（Field="email"） |
| 21 | defer/close-error | 問題なし | [Spec: Defer statements](https://go.dev/ref/spec#Defer_statements) | `defer closer.Close()` は戻り値を捨てるため error は nil。named return を defer で更新すると `ErrClose` になる |
| 22 | context/deadline | 問題なし | [context.WithDeadline](https://pkg.go.dev/context#WithDeadline) | 過去の期限は直ちに Done が閉じ、`Err()` は `context.DeadlineExceeded` |
| 23 | channel/nil-channel-select | 問題なし | [Spec: Select statements](https://go.dev/ref/spec#Select_statements) | nil channel の case は never ready で、`default` が選ばれる |
| 24 | concurrency/once-panic | 問題なし | [sync.Once.Do](https://pkg.go.dev/sync#Once.Do) | f がpanicしても Once は完了扱いになり、以後の Do は f を呼ばない（2回目は skip、calls==1） |
| 25 | encoding/json-unexported | 問題なし | [json.Marshal](https://pkg.go.dev/encoding/json#Marshal) | 非公開フィールドは JSON に出ない（`json:"secret"` タグ付きでも同様）。出力は `{"name":"gopher"}` |
| 26 | concurrency/sync-map-type-assertion | 問題なし | [sync.Map.Load](https://pkg.go.dev/sync#Map.Load) | `Load` は `(any, bool)`。int はアサート成功、string はアサート失敗で `(0, false)` |
| 27 | http/response-body-close | 問題なし | [net/http.Response](https://pkg.go.dev/net/http#Response) | Response.Body は呼び出し側が close する。`defer Close()` と `io.ReadAll` を trackedBody で検証している |
| 28 | time/duration-unit | 問題なし | [time.Duration](https://pkg.go.dev/time#Duration) | Duration は int64 のナノ秒単位。`Duration(100) == 100*time.Nanosecond`、`100*time.Millisecond == 100ms` |
| 29 | context/value-key-collision | 問題なし | [context.WithValue](https://pkg.go.dev/context#WithValue) | 文字列キーは衝突し、内側の WithValue が前の値を隠す。独自型キーなら共存する |
| 30 | loop/range-length-snapshot | 問題なし | [Spec: For statements](https://go.dev/ref/spec#For_statements) | `range` の式は開始時に一度だけ評価される。反復中に append しても visited は `[1 2 3]` |
| 31 | defer/recover-direct-call | 問題なし | [Spec: Handling panics](https://go.dev/ref/spec#Handling_panics) | `recover` は deferred function から直接呼ばれた場合のみ有効。ヘルパー経由では nil になり panic が外へ伝播する |
| 32 | channel/send-after-close | 問題なし | [Spec: Channel types](https://go.dev/ref/spec#Channel_types) | close 済み channel への送信は run-time panic。受信がゼロ値を返すのとは異なる |
| 33 | encoding/json-unknown-fields | 修正済み | [Decoder.DisallowUnknownFields](https://pkg.go.dev/encoding/json#Decoder.DisallowUnknownFields) | 既定の Unmarshal は未知キーを無視し、DisallowUnknownFields はエラーを返す。実際のエラー文字列は `json: unknown field "role"` で、`outcome` の接頭辞欠落を修正 |
| 34 | context/cancel-cause | 問題なし | [context.WithCancelCause](https://pkg.go.dev/context#WithCancelCause) | `cancel(cause)` で `Err()` は `context.Canceled`、`context.Cause` は渡した error（Go 1.20 導入） |
| 35 | values/array-vs-slice | 問題なし | [Spec: Array types](https://go.dev/ref/spec#Array_types) | 配列は値渡しで元は変わらず、slice は要素を共有して `"changed"` になる |
| 36 | methods/value-vs-pointer-receiver | 修正済み | [Spec: Method declarations](https://go.dev/ref/spec#Method_declarations) | value receiver はコピーを更新し、pointer receiver は呼び出し元を更新する。`testName` が実関数 `TestValueReceiver…` と大小文字不一致のため修正 |
| 37 | channel/buffered-send | 修正済み | [Spec: Channel types](https://go.dev/ref/spec#Channel_types) | buffered channel は容量まで受信者なしで送信できる（容量0は不可、容量1は可）。`testName` の大小文字を実関数 `TestBufferedChannel…` に一致させた |

## 参照した仕様・ドキュメント

- [The Go Programming Language Specification](https://go.dev/ref/spec) — String types / For statements / Appending and copying slices / Map types / Interface types / Comparison operators / Defer statements / Select statements / Receive operator / Channel types / Handling panics / Array types / Method declarations / Conversions
- [Go 1.20 Release Notes](https://go.dev/doc/go1.20) — `errors.Join`、`context.WithCancelCause`
- [Go 1.21 Release Notes](https://go.dev/doc/go1.21) — `slices`、`sync.OnceValues`
- [Go 1.22 Release Notes](https://go.dev/doc/go1.22) — per-iteration loop variable、range over int
- [fmt.Errorf](https://pkg.go.dev/fmt#Errorf)
- [errors: Is / As / Join](https://pkg.go.dev/errors)
- [context: WithCancel / WithDeadline / WithValue / WithCancelCause / Cause](https://pkg.go.dev/context)
- [encoding/json: Marshal / Decoder.DisallowUnknownFields](https://pkg.go.dev/encoding/json)
- [strings.Builder](https://pkg.go.dev/strings#Builder)
- [slices.Clone](https://pkg.go.dev/slices#Clone)
- [sync: Once / Map](https://pkg.go.dev/sync)
- [net/http: Response](https://pkg.go.dev/net/http#Response)
- [time: Time / Duration](https://pkg.go.dev/time)

## 検証

実行環境: `go version go1.27.4 windows/amd64`、`go.mod` は `go 1.22`。CI（`.github/workflows/ci.yml`）は `go-version: "1.22.x"`。

1. `go test ./... -count=1` — 全14パッケージ `ok`（キャッシュ無効で実行）
2. `go vet ./...` — `examples/encoding/unexported.go:7` に `struct field secret has json tag but is not exported` を報告。この教材の題材そのもの（非公開フィールドは JSON に出ないことを示す例）で、変更前から同じ。ローカル Go 1.27 の structtag 解析によるもので、CI は vet を実行しない
3. `node scripts/verify-doc-counts.mjs` — 37テーマ / 7カテゴリ（Language 8, Collections 6, Error Handling 6, Concurrency 11, Date / Time 2, Encoding 3, HTTP 1）で一致
4. `gofmt -l examples` — ローカルの作業ツリーは `core.autocrlf=true` のため全ファイルが CRLF になり差分として列挙される（index は LF）。CI（Linux）の `gofmt -d` 検査は index の LF を評価するため、整形の変更は行っていない
5. 実行時挙動の実測（リポジトリ外の一時ディレクトリ）— 動的型が異なる interface 同士の比較は `false` でpanicしない／同一の slice 型同士の比較は `comparing uncomparable type []int` でpanicする／`DisallowUnknownFields` のエラーは `json: unknown field "role"`。3点とも教材の記述と一致
