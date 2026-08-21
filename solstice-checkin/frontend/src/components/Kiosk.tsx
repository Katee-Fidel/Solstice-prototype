'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Info, Loader2, Printer, QrCode, ScanLine, ShieldCheck, Sparkles, Ticket, XCircle, AlertTriangle } from 'lucide-react';
import { API_URL, demoPrinter, getActivity, requestCheckIn, resetDemo, retryCheckIn } from '@/lib/api';
import { demoAttendees } from '@/data';
import type { ActivityEntry, Attendee, CheckInOperation, CheckInState, ProgressStepKey, SseMessage } from '@/types';

const statusLabel: Record<CheckInState, string> = {
  READY: 'Ready', SCANNING: 'Scanning', PENDING: 'Awaiting printer confirmation', CHECKED_IN: '✓ Checked In',
  ALREADY_CHECKED_IN: 'Already checked in', PRINT_FAILED: 'Print failed', ERROR: 'Error',
};

const steps: { key: ProgressStepKey; label: string; icon: typeof QrCode }[] = [
  { key: 'QR_SCANNED', label: 'QR Scanned', icon: QrCode },
  { key: 'REQUEST_ACCEPTED', label: 'Check-In Request Accepted', icon: ShieldCheck },
  { key: 'BADGE_PRINTING', label: 'Badge Printing', icon: Printer },
  { key: 'WAITING_CONFIRMATION', label: 'Waiting for Confirmation', icon: CheckCircle2 },
];

function fmtTime(iso: string) { return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }

export default function Kiosk() {
  const [state, setState] = useState<CheckInState>('READY');
  const [operation, setOperation] = useState<CheckInOperation | null>(null);
  const [attendee, setAttendee] = useState<Attendee | null>(null);
  const [activity, setActivity] = useState<ActivityEntry[]>([]);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const locked = state === 'SCANNING' || state === 'PENDING';

  const applyOperation = useCallback((result: CheckInOperation) => {
    setOperation(result);
    setState(result.status);
    if (result.status === 'PENDING' && attendee) {
      setActivity(prev => [{ id: result.checkInId, attendeeName: attendee.name, registrationId: attendee.registrationId, ticket: attendee.ticket, status: 'PENDING', timestamp: result.timestamp }, ...prev.filter(x => x.id !== result.checkInId)].slice(0, 8));
    }
    if (result.status === 'CHECKED_IN' || result.status === 'PRINT_FAILED') {
      setActivity(prev => prev.map(x => x.id === result.checkInId ? { ...x, status: result.status, timestamp: result.timestamp } : x));
    }
  }, [attendee]);

  useEffect(() => {
    getActivity().then(setActivity).catch(() => undefined);
    const source = new EventSource(`${API_URL}/api/check-ins/events`);
    const onUpdate = (event: MessageEvent<string>) => {
      const message = JSON.parse(event.data) as SseMessage;
      const result = message.operation;
      if (result.attendeeId === attendee?.attendeeId) {
        setOperation(result);
        setState(result.status);
      }
      getActivity().then(setActivity).catch(() => undefined);
    };
    source.addEventListener('CHECK_IN_UPDATED', onUpdate);
    return () => source.close();
  }, [attendee?.attendeeId]);

  useEffect(() => { if (!locked) inputRef.current?.focus(); }, [locked]);

  const scan = async (value: string) => {
    if (!value.trim() || locked) return;
    setError(''); setCode(''); setState('SCANNING'); setOperation(null);
    const selected = demoAttendees.find(a => a.registrationId === value.trim() || a.attendeeId === value.trim()) ?? null;
    setAttendee(selected);
    try {
      const result = await requestCheckIn(value.trim());
      setOperation(result);
      setState(result.status);
      if (result.status === 'PENDING' && selected) {
        setActivity(prev => [{ id: result.checkInId, attendeeName: selected.name, registrationId: selected.registrationId, ticket: selected.ticket, status: 'PENDING', timestamp: result.timestamp }, ...prev].slice(0, 8));
      } else if (result.status === 'ALREADY_CHECKED_IN' && selected) {
        setActivity(prev => [{ id: `${result.checkInId}-duplicate-${Date.now()}`, attendeeName: selected.name, registrationId: selected.registrationId, ticket: selected.ticket, status: 'ALREADY_CHECKED_IN', timestamp: result.timestamp }, ...prev].slice(0, 8));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not reach the check-in server.');
      setState('ERROR');
    }
  };

  const retry = async () => {
    if (!attendee) return;
    setState('SCANNING'); setError('');
    try { const result = await retryCheckIn(attendee.attendeeId); applyOperation(result); }
    catch (e) { setError(e instanceof Error ? e.message : 'Retry failed.'); setState('ERROR'); }
  };

  const reset = async () => {
    await resetDemo().catch(() => undefined);
    setState('READY'); setOperation(null); setAttendee(null); setActivity([]); setError(''); setCode('');
  };

  const currentStep = useMemo<ProgressStepKey>(() => {
    if (state === 'SCANNING') return 'QR_SCANNED';
    if (state === 'PENDING') return operation?.step === 'REQUEST_ACCEPTED' ? 'BADGE_PRINTING' : 'WAITING_CONFIRMATION';
    return operation?.step ?? 'QR_SCANNED';
  }, [state, operation]);

  const currentIndex = steps.findIndex(s => s.key === currentStep);

  return (
    <div className="app-shell">
      <header className="header">
        <div className="brand-row">
          <span className="brand-icon"><Sparkles size={21} /></span>
          <div><div className="eyebrow">Solstice Events Co.</div><div className="brand-title">Solstice Tech Summit 2026</div></div>
        </div>
        <div className="online"><span className="online-dot" /> Kiosk Online</div>
      </header>

      <main className="main">
        <div className="tagline">Connect. Innovate. Build What's Next.</div>
        <div className="layout">
          <section className="card scanner-card">
            <h1>Welcome to <span>Solstice Tech Summit</span></h1>
            <p className="lead">Scan your attendee QR code to check in and print your badge.</p>
            <div className="scanner-frame">
              <div className="scanner-corners"><i/><i/><i/><i/></div>
              {locked ? <Loader2 className="scanner-symbol spin" size={68}/> : <QrCode className="scanner-symbol" size={76}/>} 
              <div className="scanner-help">{locked ? 'Hold still — processing your check-in.' : 'Hold your QR code inside the frame'}</div>
              {!locked && <div className="scanline" />}
            </div>
            <form className="scan-form" onSubmit={e => { e.preventDefault(); scan(code); }}>
              <label htmlFor="qr-input">QR / registration code</label>
              <div className="input-row"><input ref={inputRef} id="qr-input" value={code} onChange={e => setCode(e.target.value)} placeholder="e.g. SOL-001" disabled={locked} autoComplete="off"/><button disabled={locked || !code.trim()} type="submit">Scan</button></div>
            </form>
            <div className="demo-box"><div className="demo-label"><ScanLine size={16}/> Demo controls — development only</div><div className="demo-buttons">{demoAttendees.map(a => <button key={a.attendeeId} disabled={locked} onClick={() => scan(a.registrationId)}>{a.name}</button>)}</div></div>
          </section>

          <div className="right-column">
            <section className="card status-card">
              <div className="eyebrow">Check-in status</div>
              {state === 'READY' && <><h2><QrCode/> Ready to Check In</h2><p>Scan your QR code to begin.</p></>}
              {state === 'SCANNING' && <><h2><Loader2 className="spin"/> Scanning attendee…</h2><div className="progress"><span style={{width:'25%'}}/></div></>}
              {state === 'PENDING' && <><h2>Preparing Your Badge</h2><p>Your check-in has been received. We're waiting for the badge printer to confirm your badge.</p><div className="progress"><span style={{width:'70%'}}/></div><div className="pill warning"><Loader2 className="spin" size={16}/> Waiting for printer confirmation</div>{attendee && <AttendeeCard attendee={attendee} state={state}/>}<Progress currentIndex={currentIndex}/></>}
              {state === 'CHECKED_IN' && attendee && <><h2 className="success-title"><CheckCircle2/> You're Checked In</h2><p>Badge printed successfully.</p><AttendeeCard attendee={attendee} state={state}/><div className="pill success"><CheckCircle2 size={16}/> Check-in complete</div><Progress currentIndex={currentIndex} complete/><button className="primary wide" onClick={() => { setState('READY'); setAttendee(null); setOperation(null); }}>Scan Next Attendee</button></>}
              {state === 'ALREADY_CHECKED_IN' && attendee && <><h2><Info/> Already Checked In</h2><div className="notice">{attendee.name} has already checked in.<small>No additional badge was printed.</small></div><AttendeeCard attendee={attendee} state={state}/><button className="secondary wide" onClick={() => { setState('READY'); setAttendee(null); setOperation(null); }}>Return to Check-In</button></>}
              {state === 'PRINT_FAILED' && <><h2><AlertTriangle/> Badge Printing Failed</h2><p>We couldn't confirm your badge was printed.</p>{attendee && <AttendeeCard attendee={attendee} state={state}/>}<div className="two-buttons"><button className="primary" onClick={retry}>Try Again</button><button className="secondary" onClick={() => {setState('READY');setAttendee(null);setOperation(null);}}>Return to Check-In</button></div></>}
              {state === 'ERROR' && <><h2><XCircle/> Check-In Error</h2><p>{error || operation?.message || 'Something went wrong. Please ask a staff member for help.'}</p><button className="secondary wide" onClick={() => {setState('READY');setAttendee(null);setOperation(null);setError('');}}>Return to Check-In</button></>}
            </section>

            <section className="card activity-card"><h3>Recent Check-ins</h3>{activity.length === 0 ? <p className="muted">No activity yet. Scanned attendees will appear here.</p> : <ul>{activity.map(e => <li key={e.id}><div><strong>{e.attendeeName}</strong><small>{e.registrationId} · {e.ticket} · {fmtTime(e.timestamp)}</small></div><span className={`status-badge ${e.status.toLowerCase()}`}>{statusLabel[e.status]}</span></li>)}</ul>}</section>
            <section className="demo-box bottom-demo"><h3>Demo Controls</h3><p>Development / testing only — remove before the kiosk goes live.</p><div className="demo-buttons"><button className="secondary" onClick={() => demoPrinter('SUCCESS').then(() => getActivity().then(setActivity))}>Simulate Printer Success</button><button className="secondary" onClick={() => demoPrinter('FAILURE').then(() => getActivity().then(setActivity))}>Simulate Printer Failure</button><button className="danger" onClick={reset}>Reset Demo</button></div></section>
          </div>
        </div>
      </main>
    </div>
  );
}

function AttendeeCard({ attendee, state }: { attendee: Attendee; state: CheckInState }) {
  return <article className="attendee-card"><div className="attendee-accent"/><div className="eyebrow">Attendee</div><h3>{attendee.name}</h3><div className="chips"><span className="ticket-chip"><Ticket size={15}/>{attendee.ticket}</span><span className="id-chip">{attendee.registrationId}</span></div><p>Status: {statusLabel[state]}</p></article>;
}

function Progress({ currentIndex, complete = false }: { currentIndex: number; complete?: boolean }) {
  return <ol className="progress-list">{steps.map((s, i) => { const Icon=s.icon; const done=complete || i<currentIndex; const active=!complete && i===currentIndex; return <li key={s.key} className={`${active?'active ':''}${done?'done':''}`}><span>{active?<Loader2 className="spin" size={19}/>:<Icon size={19}/>}</span><div><strong>{s.label}</strong><small>{done?'Done':active?'In progress…':'Waiting'}</small></div></li>; })}</ol>;
}
