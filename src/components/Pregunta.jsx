/** Control para responder una pregunta de perfilamiento (Sí/No o numérica). */
export default function Pregunta({ pregunta, valor, onChange, compacta = false }) {
  return (
    <div className={`rounded-lg border border-slate-200 bg-white ${compacta ? 'p-3' : 'p-4'}`}>
      <p className="mb-2 text-sm font-medium text-slate-800">{pregunta.texto}</p>
      {pregunta.tipo === 'num' ? (
        <input type="number" min="0" max="30" className="input max-w-32" value={valor ?? ''} onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))} />
      ) : (
        <div className="flex gap-2">
          {[[true, 'Sí'], [false, 'No']].map(([v, t]) => (
            <button key={t} type="button" onClick={() => onChange(valor === v ? undefined : v)}
              className={`rounded-lg border px-4 py-1.5 text-sm font-semibold transition ${valor === v ? 'border-dif-600 bg-dif-600 text-white' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'}`}>
              {t}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
