import { markers, style } from '../claims/authorship.ts'
import { corpus } from '../claims/data.ts'
import { once } from '../claims/tools.ts'
import { type Author, judge, rate } from '../engines/style.ts'
import { Knob, n, Pick, Plate, type Shape, scale, T } from './kit.tsx'

const papers = corpus.papers.filter((p) => p.author === 'hamilton' || p.author === 'madison' || p.author === 'disputed')
const leans = once((words: number) => {
  const chosen = Array.from({ length: words }, (_, i) => i)
  return papers.map((p) => judge(corpus, p, chosen).lean)
})
const rows: { author: Author; name: string }[] = [
  { author: 'hamilton', name: 'Hamilton’s' },
  { author: 'disputed', name: 'Disputed' },
  { author: 'madison', name: 'Madison’s' },
]

/** Every paper on one line between the two men. */
export function Papers({ narrow }: Shape) {
  const words = style.words.at.value
  const lean = leans(words)
  const w = narrow ? 358 : 760
  const far = 1.06 * Math.max(...lean.map(Math.abs))
  const x = scale(-far, far, narrow ? 14 : 110, narrow ? 344 : 740)
  const high = narrow ? 104 : 86
  const y = (k: number) => 48 + k * high
  const h = y(3) + 48
  const ruler = scale(5, 200, narrow ? 24 : 110, narrow ? 334 : 730)
  // The numbered slips go in whichever lane has the most room, so that every number can be read.
  const [step, tall, wide] = narrow ? [17, 15, 24] : [20, 18, 28]
  const lanes = new Map<number, number>()
  const ends = Array<number>(narrow ? 5 : 3).fill(-99)
  for (const i of papers.flatMap((p, i) => (p.author === 'disputed' ? [i] : [])).sort((a, b) => lean[a]! - lean[b]!)) {
    const at = x(lean[i]!)
    const free = ends.findIndex((e) => at - e > wide + 2)
    const lane = free < 0 ? ends.indexOf(Math.min(...ends)) : free
    ends[lane] = at
    lanes.set(i, lane)
  }
  return (
    <Plate w={w} h={h} label={`Every paper placed between Madison and Hamilton using ${words} words`}>
      <T x={x(-far)} y={16} cls="s">
        closer to Madison
      </T>
      <T x={x(far)} y={16} at="end" cls="s">
        closer to Hamilton
      </T>
      <path class="line" d={`M${x(0)} 26V${h - 62}`} />
      {rows.map((r, k) => (
        <g key={r.author}>
          <T x={narrow ? 14 : 8} y={narrow ? y(k) - 2 : y(k) + 34} cls="b">
            {r.name}
          </T>
          <path class="thin" d={`M${x(-far)} ${y(k) + high - 20}H${x(far)}`} />
          {papers.map((p, i) => {
            if (p.author !== r.author) return null
            const wrong = r.author !== 'disputed' && lean[i]! < 0 !== (r.author === 'madison')
            if (r.author !== 'disputed')
              return (
                <g key={p.no} class="slip" style={`transform:translate(${n(x(lean[i]!))}px,${y(k) + 14 + (i % 3) * 10}px)`}>
                  <rect class={wrong ? 'f3' : 'f1'} x={-5} y={0} width={10} height={24} />
                  {wrong && (
                    <T x={lean[i]! < 0 ? 5 : -5} y={-6} at={lean[i]! < 0 ? 'end' : 'start'} cls="s b">
                      No. {p.no}
                    </T>
                  )}
                </g>
              )
            return (
              <g key={p.no} class="slip" style={`transform:translate(${n(x(lean[i]!))}px,${y(k) + 2 + lanes.get(i)! * step}px)`}>
                <rect class={lean[i]! < 0 ? 'f0' : 'f3'} x={-wide / 2} y={0} width={wide} height={tall} />
                <T x={0} y={tall - 4} at="middle" cls={lean[i]! < 0 ? 's' : 's rev b'}>
                  {p.no}
                </T>
              </g>
            )
          })}
        </g>
      ))}
      <path class="line" d={`M${ruler(5)} ${h - 26}H${ruler(200)}`} />
      <T x={ruler(200)} y={h - 44} at="end" cls="s">
        {words} commonest words
      </T>
      <Knob p={style.words} to={(v) => [ruler(v), h - 26]} from={(px) => 5 + ((px - ruler(5)) / (ruler(200) - ruler(5))) * 195} />
    </Plate>
  )
}

/** One word, and how often each paper uses it. */
export function Word({ narrow }: Shape) {
  const word = markers[style.word.at.value]!
  const at = corpus.words.indexOf(word)
  const rates = papers.map((p) => rate(p, at))
  const top = Math.max(...rates)
  const w = narrow ? 358 : 760
  const x = scale(0, top, narrow ? 14 : 110, narrow ? 344 : 740)
  const y = (k: number) => 24 + k * (narrow ? 74 : 60)
  return (
    <>
      <Pick p={style.word} label="Word" />
      <Plate w={w} h={y(3) + 22} label={`Uses of ${word} per thousand words in every paper`}>
        {rows.map((r, k) => {
          const mine = papers.map((p, i) => ({ p, v: rates[i]! })).filter((o) => o.p.author === r.author)
          const m = mine.reduce((a, o) => a + o.v, 0) / mine.length
          const base = y(k) + (narrow ? 48 : 40)
          return (
            <g key={r.author}>
              <T x={narrow ? 14 : 8} y={narrow ? base - 34 : base - 8} cls="b">
                {r.name}
              </T>
              <path class="thin" d={`M${x(0)} ${base}H${x(top)}`} />
              <path class={r.author === 'disputed' ? 'thick' : 'line'} d={mine.map((o) => `M${n(x(o.v))} ${base}v-24`).join('')} />
              <path class="mean" d={`M${n(x(m))} ${base + 2}l-5 9h10z`} />
            </g>
          )
        })}
        <T x={x(0)} y={y(3) + 16} cls="s">
          never
        </T>
        <T x={x(top)} y={y(3) + 16} at="end" cls="s">
          {top.toFixed(1)} per thousand words
        </T>
      </Plate>
    </>
  )
}
