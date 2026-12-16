import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'

const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', timeStyle: 'medium' })
const time = iso => clock.format(new Date(iso))

function Payment({ payment: p }) {
  const paise = BigInt(p.amountPaise)
  return <>
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="font-mono text-sm text-teal-800">{p.paymentId} / UPI</p>
        <h1 className="my-3 text-5xl font-semibold tracking-tight">
          ₹{(paise / 100n).toLocaleString('en-IN')}.{String(paise % 100n).padStart(2, '0')}
        </h1>
        <p className="font-mono text-sm">RRN {p.rrn}</p>
      </div>
      <span className="rounded-full bg-amber-100 px-4 py-2 text-sm font-medium text-amber-950">Awaiting network evidence</span>
    </div>
    <section className="mt-9 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="mb-5 text-xl font-semibold">Payment timeline</h2>
      <p className="mb-3 text-sm text-slate-600">10 March 2026 · India Standard Time</p>
      {p.events.map(e => <div key={e.eventId} className="grid grid-cols-2 gap-2 border-t border-slate-200 py-5 sm:grid-cols-4">
        <time className="font-mono" dateTime={e.occurredAt}>{time(e.occurredAt)}</time>
        <strong>{e.source}</strong><span>{e.status}</span>
        <span className="font-mono text-slate-600">{e.eventId}</span>
      </div>)}
      <div className="rounded-xl bg-teal-50 p-5 text-teal-950">
        <h3 className="font-semibold">Request the next network report</h3>
        <p className="mt-1">Coverage ends at {time(p.networkCoveredUntil)}, before the debit. The timeout alone cannot confirm whether the beneficiary received the money.</p>
      </div>
    </section>
  </>
}

function App() {
  const [payment, setPayment] = useState(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    fetch('/api/sample').then(response => {
      if (!response.ok) throw Error()
      return response.json()
    }).then(setPayment).catch(() => setFailed(true))
  }, [])
  return <>
    <header className="bg-[#102e35] text-white">
      <div className="mx-auto flex max-w-4xl items-center justify-between p-6">
        <strong className="text-2xl tracking-tight">Recon<span className="text-teal-300">X</span></strong>
        <span className="text-sm text-teal-100">Synthetic case · Read only</span>
      </div>
    </header>
    <main className="mx-auto max-w-4xl px-6 py-14">
      {failed ? <p role="alert">Sample unavailable. Check Spring Boot and PostgreSQL, then <a className="underline" href="/">retry</a>.</p>
        : payment ? <Payment payment={payment} /> : <p role="status">Loading evidence…</p>}
    </main>
  </>
}

createRoot(document.getElementById('root')).render(<App />)
