import { useEffect, useRef, type RefObject } from 'react';
import {
  useCreateDemoRequest, useCreateLead, useGetDemoAvailability, type AdminSlot,
} from '@workspace/api-client-react';
import { analyticsTheme, trackAnalyticsEvent } from '@/lib/tracking';
import { leadAttribution, publicFormError } from '@/lib/public-forms';
import { usePhoneCountries } from '@/components/PhoneField';
import { extractPhoneServerError, validateNationalPhone } from '@/lib/phone';

/*
 * Port of the BookDemo.html step script (same ids, classes, go(), validation and `err`/`sel`/`show`/`on`
 * toggles). Deviations required by the brief: step 1 creates the lead (useCreateLead), the day/slot chips
 * come from useGetDemoAvailability, 2-3 slots are required, and Confirm sends useCreateDemoRequest.
 */
const timeZone = 'Asia/Kolkata';
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const dayKey = (d: Date) => d.toLocaleDateString('en-CA', { timeZone });
const calendarDate = (d: Date) => Object.fromEntries(new Intl.DateTimeFormat('en-US', {
  timeZone, weekday: 'short', day: 'numeric', month: 'short',
}).formatToParts(d).map(part => [part.type, part.value]));
const timeLabel = (d: Date) => d.toLocaleTimeString('en-US', { timeZone, hour: 'numeric', minute: '2-digit' });
const modeOf = (text: string) => /phone call/i.test(text)
  ? null : /on-?site/i.test(text) ? 'onsite' : 'online';
type OfferedSlot = AdminSlot & { bdUserId: string };

export interface DemoPhoneBridge {
  phone: string;
  phoneCountryId: number | null;
  setPhoneError: (msg: string | null) => void;
}

export function useDemoV3Runtime(
  rootRef: RefObject<HTMLElement | null>,
  phoneBridge: RefObject<DemoPhoneBridge>,
) {
  const { data: availability, isLoading, isError } = useGetDemoAvailability();
  const { countries, defaultIndiaId } = usePhoneCountries();
  const createLead = useCreateLead();
  const createDemo = useCreateDemoRequest();
  const api = useRef({
    createLead: createLead.mutate,
    createDemo: createDemo.mutate,
    countries,
    defaultIndiaId,
  });
  const booking = useRef<{
    leadId: string | null;
    busy: boolean;
    selected: Array<OfferedSlot & { label: string }>;
  }>({ leadId: null, busy: false, selected: [] });
  api.current = {
    createLead: createLead.mutate,
    createDemo: createDemo.mutate,
    countries,
    defaultIndiaId,
  };

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const $ = <T extends HTMLElement = HTMLElement>(id: string) => root.querySelector('#' + id) as T;
    const bars = [...root.querySelectorAll<HTMLElement>('#steps i')];
    const off: Array<() => void> = [];
    const on = (el: EventTarget, type: string, fn: EventListener) => { el.addEventListener(type, fn); off.push(() => el.removeEventListener(type, fn)); };

    function go(n: number) {
      ['s1', 's2', 's3'].forEach((s, i) => $(s).classList.toggle('show', i === n));
      bars.forEach((b, i) => b.classList.toggle('on', i <= n));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Availability can refetch while the calendar is open. Do not lose the
    // already-created lead or the user's selected slots when it does.
    const state = booking.current;
    const selected = state.selected;
    let leadError = root.querySelector<HTMLElement>('#leaderr');
    if (!leadError) {
      leadError = document.createElement('p');
      leadError.id = 'leaderr'; leadError.className = 'note'; leadError.setAttribute('role', 'alert');
      $('s1').appendChild(leadError);
    }
    const unsupported = $<HTMLSelectElement>('mode').querySelector('option:last-child');
    if (unsupported && /phone call/i.test(unsupported.textContent ?? '')) {
      (unsupported as HTMLOptionElement).disabled = true; (unsupported as HTMLOptionElement).hidden = true;
    }
    $('s2').querySelector('.sub')!.textContent = 'Choose 2 or 3 available slots (IST). Our team will confirm one.';

    const s1Submit = $('s1').querySelector<HTMLButtonElement>('button[type="submit"]');
    const setStep1Busy = (busy: boolean) => {
      state.busy = busy;
      if (s1Submit) s1Submit.disabled = busy;
    };

    on($('s1'), 'submit', (e) => {
      e.preventDefault();
      if (state.busy) return;
      let ok = true;
      ['name', 'company', 'email'].forEach((id) => {
        const el = $<HTMLInputElement>(id);
        const bad = !el.value.trim() || (id === 'email' && !/^\S+@\S+\.\S+$/.test(el.value));
        el.classList.toggle('err', bad); if (bad) ok = false;
      });
      const bridge = phoneBridge.current;
      const resolvedCountryId = bridge.phoneCountryId ?? api.current.defaultIndiaId;
      const country = api.current.countries.find(c => c.id === resolvedCountryId);
      const phoneValidation = validateNationalPhone(bridge.phone, country);
      bridge.setPhoneError(phoneValidation);
      if (phoneValidation) ok = false;
      if (!ok || !country) return;

      const modeInput = $<HTMLSelectElement>('mode');
      const mode = modeOf(modeInput.value);
      modeInput.setCustomValidity(mode ? '' : 'Phone-call demos are not supported by booking yet. Choose Online or On-site.');
      if (!mode) { modeInput.reportValidity(); return; }
      setStep1Busy(true);
      leadError!.textContent = '';
      api.current.createLead(
        {
          data: {
            ...leadAttribution(),
            contactName: $<HTMLInputElement>('name').value.trim(),
            company: $<HTMLInputElement>('company').value.trim(),
            email: $<HTMLInputElement>('email').value.trim(),
            phone: bridge.phone.trim(),
            phoneCountryId: country.id,
            entryPoint: 'Demo Booking',
          },
        },
        {
          onSuccess: (lead) => {
            state.leadId = lead.leadId;
            trackAnalyticsEvent('demo_lead_submitted', { theme: analyticsTheme(null), location: 'demo_form', mode });
            go(1);
          },
          onError: (error) => {
            const phoneErr = extractPhoneServerError(error);
            if (phoneErr) {
              bridge.setPhoneError(phoneErr);
              leadError!.textContent = '';
            } else {
              leadError!.textContent = publicFormError(error);
            }
          },
          onSettled: () => { setStep1Busy(false); },
        },
      );
    });
    ['name', 'company', 'email'].forEach((id) => on($(id), 'input', (e) => (e.target as HTMLElement).classList.remove('err')));
    on($('mode'), 'change', () => $<HTMLSelectElement>('mode').setCustomValidity(''));

    // Days and slots from Admin availability (same `.day` / `.slot` chip markup as the design).
    const slots = (availability ?? []).flatMap((a) => a.slots.map(s => ({ ...s, bdUserId: a.bdUserId })))
      .filter((s, i, all) => all.findIndex((x) => x.start === s.start) === i)
      .sort((a, b) => a.start.localeCompare(b.start));
    // Remove choices withdrawn by Admin on refetch; never allow a stale selection to submit.
    const fresh = selected.filter(s => slots.some(v => v.start === s.start && v.end === s.end && v.bdUserId === s.bdUserId));
    selected.splice(0, selected.length, ...fresh);
    const byDay = new Map<string, { date: Date; slots: OfferedSlot[] }>();
    slots.forEach((s) => {
      const d = new Date(s.start);
      const k = dayKey(d);
      if (!byDay.has(k)) byDay.set(k, { date: d, slots: [] });
      byDay.get(k)!.slots.push(s);
    });
    const daysEl = $('days');
    const slotsEl = $('slots');
    daysEl.innerHTML = '';
    slotsEl.innerHTML = '';
    $('pickerr').textContent = isError ? 'Could not load available times. Please reload and try again.'
      : isLoading ? 'Loading available times…' : slots.length ? '' : 'No demo slots are available. Please contact us.';

    function renderSlots(list: OfferedSlot[], dayLabel: string) {
      slotsEl.innerHTML = '';
      list.forEach((s) => {
        const t = timeLabel(new Date(s.start));
        const b = document.createElement('button'); b.type = 'button'; b.className = 'slot'; b.textContent = t;
        if (selected.some((x) => x.start === s.start)) b.classList.add('sel');
        b.onclick = () => {
          const i = selected.findIndex((x) => x.start === s.start);
          if (i > -1) { selected.splice(i, 1); b.classList.remove('sel'); }
          else if (selected.length < 3) { selected.push({ ...s, label: `${dayLabel} · ${t}` }); b.classList.add('sel'); }
          else { $('pickerr').textContent = 'You can choose up to 3 time slots.'; return; }
          $('pickerr').textContent = '';
        };
        slotsEl.appendChild(b);
      });
    }

    byDay.forEach(({ date: d, slots: list }) => {
      const date = calendarDate(d);
      const label = `${date.weekday}, ${date.day} ${date.month}`;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'day';
      b.innerHTML = `${date.weekday}<small>${date.day} ${date.month}</small>`;
      b.onclick = () => { [...daysEl.children].forEach((x) => x.classList.remove('sel')); b.classList.add('sel'); renderSlots(list, label); };
      daysEl.appendChild(b);
    });

    const back = $('back');
    back.onclick = () => go(0);
    const confirm = $<HTMLButtonElement>('confirm');
    confirm.onclick = () => {
      if (state.busy) return;
      if (!state.leadId) { go(0); return; }
      if (selected.length < 2 || selected.length > 3) { $('pickerr').textContent = 'Please choose 2 to 3 time slots.'; return; }
      $('pickerr').textContent = '';
      state.busy = true;
      confirm.disabled = true;
      const modeText = $<HTMLSelectElement>('mode').value;
      const mode = modeOf(modeText);
      if (!mode) { state.busy = false; confirm.disabled = false; go(0); return; }
      api.current.createDemo(
        { data: { leadId: state.leadId, preferredSlots: selected.map(({ start, end, bdUserId }) => ({ start, end, bdUserId })), mode } },
        {
          onSuccess: () => {
            trackAnalyticsEvent('demo_booked', { theme: analyticsTheme(null), location: 'demo_booking', mode });
            $('summary').innerHTML = `<div><span>Name</span><b>${esc($<HTMLInputElement>('name').value)}</b></div><div><span>Company</span><b>${esc($<HTMLInputElement>('company').value)}</b></div><div><span>When</span><b>${selected.map((s) => esc(s.label)).join('<br>')}</b></div><div><span>Mode</span><b>${esc(modeText)}</b></div>`;
            $('s3').querySelector('h2')!.textContent = 'Request received';
            $('s3').querySelector('.sub')!.textContent = 'Request received. Our team will confirm one of your slots.';
            go(2);
          },
          onError: error => { $('pickerr').textContent = publicFormError(error); },
          onSettled: () => { state.busy = false; confirm.disabled = false; },
        },
      );
    };

    return () => {
      off.forEach((f) => f());
      back.onclick = null;
      confirm.onclick = null;
    };
  }, [rootRef, availability, isLoading, isError]);
}
