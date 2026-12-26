import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import DrizzleArt from './DrizzleArt.jsx';
import CompanionBubble from './CompanionBubble.jsx';
const isPhone = () => window.matchMedia('(max-width: 640px)').matches;
import { loadReaction, loadStudy } from './companionApi.js';
import {
  PRACTICE_LINES,
  examMessage,
  fluffFor,
  greetingMessage,
  isNight,
  isReminderDue,
  personalMessage,
  reminderMessage,
  shuffled,
  studyStreak,
  tapMessage,
} from './companionMood.js';
import { createActor } from './companionActing.js';
import { paintPose, reducedMotion } from './companionDrawing.js';
import { chooseFlight, createFlight } from './companionFlights.js';
import { createTapCounter, pickTrick, speaksOnTap } from './companionTricks.js';
import { createVapour } from './companionVapour.js';
import {
  DRAG_FROM,
  createShakeDetector,
  fall,
  keepInside,
  limits,
  pointerVelocity,
  releaseKind,
  repivot,
  spring,
  swingTarget,
} from './companionMotion.js';
import {
  hasReactedTo,
  isCompanionOn,
  isGreetingDue,
  lastReminder,
  rememberReaction,
  rememberReminder,
  rememberTips,
  savedPlace,
  savePlace,
  setCompanionOn,
  setGreetingDue,
  subscribeToCompanion,
  tipsHeard,
} from './companionPreference.js';
import './companion.css';

const SIT_AFTER = 20000;
const SLEEP_AFTER = 60000;
const DIZZY_FOR = 3200;
const GRUMPY_FOR = 2500;
const JUMP = { wave: 560, spin: 800 };
const SPIN_FOR = 600; // His time in the air at that speed.
const MOOD_FOR = 9000;
const REMINDER_CHECK = 3000;
const GREETING_CHECK = 1000;
// Moves Drizzle by writing styles straight to the element: React does not re-render while he is
// carried, and the animation loop runs only while something is moving.
// `onLeave` is called when he moves away from where he stood, `onTapped` when he has
// landed after a tap on which he speaks. `isSpeaking` says whether his message is showing.
function bringToLife(root, grab, trail, shadow, { onLeave, onTapped, isSpeaking }) {
  const middle = () => [root.offsetWidth / 2, root.offsetHeight / 2];
  let body = { x: 0, y: 0, vx: 0, vy: 0, angle: 0, spin: 0, squash: 0, squashSpeed: 0 };
  let pivot = middle();
  let held = null;
  let flutter = false;
  let speech = null; // Called once he lands, because leaving the floor closes his message.
  let taps = 0;
  let trick;
  let playing = null;
  let spinFrom = 0;
  let turn = 0;
  const actor = createActor();
  const tooManyTaps = createTapCounter();
  let flight = null; // While he is thrown, companionFlights.js moves him.
  let lastFlight;
  let floor = 0;
  let frame = 0;
  let lastFrame = 0;
  const timers = {};
  const vapour = createVapour(trail, () => {
    const style = getComputedStyle(root);
    const colour = (name) => style.getPropertyValue(name).trim();
    return { light: colour('--dz-light'), mist: colour('--dz-fill'), shade: colour('--dz-shade') };
  });

  function bounds() {
    // Notices pinned to the bottom, such as the cookie message, raise the floor.
    const notice = document.querySelector('[data-bottom-notice]');
    return limits({
      width: document.documentElement.clientWidth,
      height: window.innerHeight,
      boxWidth: root.offsetWidth,
      boxHeight: root.offsetHeight,
      bottomGap: notice ? notice.offsetHeight : 0,
    });
  }

  function paint() {
    const { style } = root;
    style.transformOrigin = `${pivot[0]}px ${pivot[1]}px`;
    style.transform = `translate3d(${body.x}px, ${body.y}px, 0) rotate(${body.angle + turn}deg)`;
    style.setProperty('--squash-x', 1 + body.squash * 0.7);
    style.setProperty('--squash-y', 1 - body.squash);
    const speed = Math.hypot(body.vx, body.vy);
    const rush = Math.min(speed / 1400, 1);
    style.setProperty('--rush', rush);
    style.setProperty('--trail', `${body.angle * 0.9}deg`);
    style.setProperty('--look-x', `${Math.max(-1, Math.min(1, body.vx / 500)) * 2.4}px`);
    style.setProperty('--look-y', `${Math.max(-1, Math.min(1, body.vy / 500)) * 2.4}px`);
  }

  // His shadow stays on the floor and fades in as he leaves it. Standing, he covers it.
  function paintShadow() {
    const height = Math.max(0, floor - body.y);
    const near = Math.max(0, 1 - height / 240);
    shadow.style.opacity = Math.min(height / 8, 1) * near * 0.24;
    shadow.style.transform = `translate3d(${body.x}px, ${floor + root.offsetHeight - 7}px, 0) scale(${0.4 + near * 0.5}, 1)`;
  }

  function setState(state) {
    root.dataset.state = state;
    // Being pressed is not leaving yet: it may be a tap. See carry().
    if (!['idle', 'sitting', 'held'].includes(state)) onLeave();
  }

  function flag(name, duration, value = '', after = () => {}) {
    root.dataset[name] = value;
    clearTimeout(timers[name]);
    timers[name] = setTimeout(() => {
      delete root.dataset[name];
      after();
    }, duration);
  }

  function settle() {
    setState('idle');
    clearTimeout(timers.sit);
    clearTimeout(timers.sleep);
    if (reducedMotion()) return;
    timers.sit = setTimeout(() => setState('sitting'), SIT_AFTER);
    timers.sleep = setTimeout(() => setState('asleep'), SLEEP_AFTER);
  }

  function wake() {
    clearTimeout(timers.sit);
    clearTimeout(timers.sleep);
  }

  // A puff of vapour that drifts this far, then thins out.
  function puff(x, y, size, driftX = 0, driftY = -6) {
    vapour.add({ x, y, radius: size / 2, vx: driftX * 3.4, vy: driftY * 3.4 });
  }

  function burst() {
    const [halfWidth] = middle();
    const x = body.x + halfWidth;
    const y = body.y + root.offsetHeight - 8;
    [-1, 1].forEach((side) => puff(x + side * halfWidth * 0.6, y, halfWidth * 0.6, side * 22, -6));
  }

  function sneeze() {
    const [halfWidth, halfHeight] = middle();
    const x = body.x + halfWidth * 0.4;
    const y = body.y + halfHeight * 1.25;
    puff(x, y, halfWidth * 0.85, -halfWidth * 1.9, -3);
    puff(x + 4, y + 3, halfWidth * 0.5, -halfWidth * 1.2, 8);
    puff(x + 2, y - 5, halfWidth * 0.36, -halfWidth * 1.5, -16);
  }

  function breatheOut() {
    const [halfWidth, halfHeight] = middle();
    const x = body.x + halfWidth;
    const y = body.y + halfHeight * 1.25;
    [-1, 1].forEach((side) =>
      puff(x + side * halfWidth * 0.8, y, halfWidth * 0.6, side * halfWidth * 1.1, -8)
    );
  }

  const standing = () => !held && body.y >= floor - 1;

  function perform(name) {
    playing = name;
    root.dataset.trick = name;
    actor.play(name, performance.now());
    run();
  }

  function stopTrick() {
    playing = null;
    turn = 0;
    spinFrom = 0;
    actor.end();
    delete root.dataset.trick;
  }

  function act(now, dt) {
    const acted = actor.step(now, dt);
    acted.cues.forEach((cue) => {
      if (cue === 'sneeze') sneeze();
      if (cue === 'breathe') breatheOut();
      if (cue === 'jump' && standing()) {
        body.vy = -JUMP[playing];
        if (playing === 'spin') spinFrom = now;
        burst();
        setState('flying');
      }
    });
    if (spinFrom) {
      // Slow to start, quick in the middle, slow to finish.
      const done = Math.min((now - spinFrom) / SPIN_FOR, 1);
      turn = done < 1 ? 180 * (1 - Math.cos(Math.PI * done)) : 0;
      if (done === 1) spinFrom = 0;
    }
    paintPose(root, acted);
    if (!acted.busy && playing) stopTrick();
    return acted.busy;
  }

  // Something different on every tap.
  function doTrick(now) {
    if ('grumpy' in root.dataset) {
      perform('huff');
    } else if (tooManyTaps(now)) {
      flag('grumpy', GRUMPY_FOR, '', () => {
        if (!held) perform('cheer');
      });
      perform('huff');
    } else {
      trick = pickTrick(trick, { grounded: isSpeaking() });
      perform(trick);
    }
  }

  function turnAround(point) {
    body = repivot(body, pivot, point);
    pivot = point;
  }

  // One frame of being thrown.
  function fly(dt) {
    const now = flight.step(dt);
    const { x, y, vx, vy, angle, stretch, axis, form, open } = now;
    Object.assign(body, { x, y, vx, vy, angle, spin: 0, squash: 0, squashSpeed: 0 });
    paint();
    root.style.transform =
      `translate3d(${x}px, ${y}px, 0) rotate(${axis}rad) ` +
      `scale(${Math.exp(stretch)}, ${Math.exp(-stretch)}) rotate(${-axis}rad) rotate(${angle}deg)`;
    root.style.setProperty('--trail', '0deg');
    root.style.setProperty('--open', open);
    root.dataset.flight = form === 'whole' ? now.phase : form;
    const { curl, wings, foot, size, look, face } = now;
    const still = { lean: 0, shift: 0, stretch: 0, rightFoot: 0 };
    const pose = { ...still, curl, size, look, leftWing: wings, rightWing: wings, leftFoot: foot };
    paintPose(root, { pose, face });
    paintShadow();
    now.puffs.forEach(vapour.add);
    vapour.show(now.pieces);
    if (now.done) land(now.recover);
  }

  function endFlight() {
    if (!flight) return;
    flight = null;
    vapour.show([]);
    delete root.dataset.flight;
    delete root.dataset.face;
    root.style.setProperty('--open', 0);
  }

  function land(recover) {
    endFlight();
    Object.assign(body, { vx: 0, vy: 0, angle: 0 }, keepInside(body, bounds()));
    // The floor may have moved meanwhile. Then he falls the rest of the way.
    if (floor - body.y > 2) return;
    body.y = floor;
    settle();
    const { right } = bounds();
    savePlace(right ? body.x / right : 1);
    if (recover) perform(recover);
  }

  function step(now) {
    const dt = Math.min(Math.max((now - lastFrame) / 1000, 0.001), 0.032);
    lastFrame = now;
    let moving = true;
    ({ floor } = bounds());
    if (flight) {
      fly(dt);
      frame = requestAnimationFrame(step);
      return;
    }
    const acting = act(now, dt);

    if (held) {
      const { vx, vy } = pointerVelocity(held.samples, now);
      const ease = 1 - Math.exp(-18 * dt);
      body.vx += (vx - body.vx) * ease;
      body.vy += (vy - body.vy) * ease;
      body.x = held.x - pivot[0];
      body.y = held.y - pivot[1];
      [body.angle, body.spin] = spring(body.angle, body.spin, swingTarget(body.vx), 130, 9, dt);
    } else {
      const landed = fall(body, bounds(), dt, flutter);
      ({ body } = landed);
      if (landed.impact > 120) body.squashSpeed = Math.min(landed.impact / 85, 12);
      const lean = landed.resting ? 0 : swingTarget(body.vx) * 0.7;
      [body.angle, body.spin] = spring(body.angle, body.spin, lean, 190, 17, dt);
      if (landed.resting && root.dataset.state === 'flying') {
        settle();
        const { right } = bounds();
        savePlace(right ? body.x / right : 1);
        speech?.();
        speech = null;
      }
      moving =
        acting ||
        !landed.resting ||
        Math.abs(body.angle) > 0.15 ||
        Math.abs(body.spin) > 2 ||
        Math.abs(body.squash) > 0.004 ||
        Math.abs(body.squashSpeed) > 0.05;
    }
    [body.squash, body.squashSpeed] = spring(body.squash, body.squashSpeed, 0, 420, 17, dt);

    if (!moving) {
      Object.assign(body, { vx: 0, vy: 0, angle: 0, spin: 0, squash: 0, squashSpeed: 0 });
    }
    paint();
    paintShadow();
    frame = moving ? requestAnimationFrame(step) : 0;
  }

  function run() {
    if (frame) return;
    lastFrame = performance.now();
    frame = requestAnimationFrame(step);
  }

  function pickUp(event) {
    if (held || event.button !== 0) return;
    event.preventDefault();
    grab.setPointerCapture(event.pointerId);
    wake();
    speech = null;
    stopTrick();
    endFlight();
    vapour.prepare();
    const now = performance.now();
    // Undo his tilt to find which part of him was taken hold of, then swing from there.
    const angle = (-body.angle * Math.PI) / 180;
    const dx = event.clientX - body.x - pivot[0];
    const dy = event.clientY - body.y - pivot[1];
    turnAround([
      pivot[0] + dx * Math.cos(angle) - dy * Math.sin(angle),
      pivot[1] + dx * Math.sin(angle) + dy * Math.cos(angle),
    ]);
    held = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      startX: event.clientX,
      startY: event.clientY,
      startedAt: now,
      travelled: 0,
      samples: [{ x: event.clientX, y: event.clientY, t: now }],
      shaken: createShakeDetector(),
    };
    setState('held');
    if (!reducedMotion()) run();
  }

  function carry(event) {
    if (!held || event.pointerId !== held.id) return;
    const now = performance.now();
    const { clientX: x, clientY: y } = event;
    held.x = x;
    held.y = y;
    held.travelled = Math.max(held.travelled, Math.hypot(x - held.startX, y - held.startY));
    if (held.travelled >= DRAG_FROM) onLeave();
    held.samples = [...held.samples.filter((sample) => now - sample.t < 200), { x, y, t: now }];
    if (reducedMotion()) {
      body.x = x - pivot[0];
      body.y = y - pivot[1];
      paint();
    } else if (held.shaken(x, y, now)) {
      flag('dizzy', DIZZY_FOR);
    }
  }

  function letGo(event) {
    if (!held || event.pointerId !== held.id) return;
    const now = performance.now();
    const { vx, vy } = pointerVelocity(held.samples, now);
    const cancelled = event.type !== 'pointerup';
    const kind = cancelled
      ? 'drop'
      : releaseKind({ travelled: held.travelled, heldMs: now - held.startedAt, vx, vy });
    held = null;

    if (reducedMotion()) {
      Object.assign(body, keepInside(body, bounds()));
      paint();
      settle();
      if (kind === 'tap') onTapped();
      return;
    }
    turnAround([root.offsetWidth / 2, root.offsetHeight / 2]);
    body = keepInside(body, bounds());
    flutter = kind === 'drop';
    body.vx = kind === 'throw' ? vx : vx * 0.4;
    body.vy = kind === 'throw' ? vy : 0;
    if (kind === 'tap') {
      taps += 1;
      speech = speaksOnTap(taps) ? onTapped : null;
      body.vx = 0;
      // A shaky click lifts him a few pixels. That is not worth a fall.
      if (floor - body.y < DRAG_FROM) body.y = floor;
      doTrick(now);
      if (standing()) {
        // He starts on his feet. Before a jump he keeps what he has to say until he lands.
        settle();
        if (!JUMP[playing]) {
          speech?.();
          speech = null;
        }
        return;
      }
    }
    setState('flying');
    if (kind === 'throw') {
      const area = bounds();
      // Dizzy, he has no wits left for anything special.
      const special = !('dizzy' in root.dataset);
      const name = special ? chooseFlight({ body, area, previous: lastFlight }) : 'plain';
      lastFlight = name;
      flight = createFlight(name, { body, area, box: [root.offsetWidth, root.offsetHeight] });
    }
    run();
  }

  function refit() {
    if (held) return;
    const area = bounds();
    const flying = Boolean(flight);
    endFlight();
    if (reducedMotion()) {
      // He stays where he was put, but if he was standing on the floor he follows it.
      if (body.y >= floor - 1) body.y = area.floor;
      body = { ...body, ...keepInside(body, area) };
      ({ floor } = area);
      paint();
      return;
    }
    const { x, y } = keepInside(body, area);
    const lifted = y < area.floor || flying;
    body = { ...body, x, y };
    paint();
    if (lifted) {
      wake();
      flutter = true;
      setState('flying');
      run();
    }
  }

  function checkNight() {
    root.toggleAttribute('data-night', isNight(new Date()));
  }

  const area = bounds();
  body.x = savedPlace() * area.right;
  body.y = area.floor;
  ({ floor } = area);
  paint();
  settle();
  checkNight();
  const nightClock = setInterval(checkNight, 60000);

  grab.addEventListener('pointerdown', pickUp);
  grab.addEventListener('pointermove', carry);
  grab.addEventListener('pointerup', letGo);
  grab.addEventListener('pointercancel', letGo);
  grab.addEventListener('lostpointercapture', letGo);
  window.addEventListener('resize', refit);

  function react(mood) {
    // Awake for it, unless he is being carried or is still falling.
    if (['sitting', 'asleep'].includes(root.dataset.state)) settle();
    flag('mood', MOOD_FOR, mood);
    if (mood === 'sunny' && !reducedMotion()) perform('celebrate');
  }

  function stop() {
    cancelAnimationFrame(frame);
    clearInterval(nightClock);
    vapour.stop();
    Object.values(timers).forEach(clearTimeout);
    grab.removeEventListener('pointerdown', pickUp);
    grab.removeEventListener('pointermove', carry);
    grab.removeEventListener('pointerup', letGo);
    grab.removeEventListener('pointercancel', letGo);
    grab.removeEventListener('lostpointercapture', letGo);
    window.removeEventListener('resize', refit);
  }

  // Gets him up with a trick to say something. Does nothing while he is busy.
  function rouse(name, talk) {
    const { state, dizzy, grumpy } = root.dataset;
    if (playing || dizzy !== undefined || grumpy !== undefined) return;
    if (!['idle', 'sitting', 'asleep'].includes(state)) return;
    settle();
    if (!reducedMotion()) perform(name);
    if (JUMP[playing]) speech = talk;
    else talk();
  }

  return { react, rouse, stop };
}

function Drizzle({
  studentId,
  name,
  finished,
  onPractise,
  practising,
  exams,
  onExam,
  viewingExams,
}) {
  const rootRef = useRef(null);
  const grabRef = useRef(null);
  const trailRef = useRef(null);
  const shadowRef = useRef(null);
  const lifeRef = useRef(null);
  const [study, setStudy] = useState(null); // False when it could not be loaded.
  const turnRef = useRef(0);
  const answersRef = useRef(0);
  const [practiceLines] = useState(() => shuffled(PRACTICE_LINES)); // Another order on each visit.
  const [message, setMessage] = useState(null);
  const messageRef = useRef(null);
  messageRef.current = message;
  const speaks = Boolean(studentId && onPractise && study && exams);

  const say = useCallback(
    (next) => {
      if (studentId) rememberReminder(studentId, Date.now());
      if (next.heard) rememberTips(studentId, next.heard);
      setMessage(next);
    },
    [studentId]
  );

  const onTapped = useRef(null);
  onTapped.current = () => {
    if (!speaks) return;
    const situation = { ...study, exams, now: new Date(), phone: isPhone() };
    say(tapMessage({ ...situation, turn: answersRef.current, heard: tipsHeard(studentId) }));
    answersRef.current += 1;
  };

  useEffect(() => {
    lifeRef.current = bringToLife(
      rootRef.current,
      grabRef.current,
      trailRef.current,
      shadowRef.current,
      {
        onLeave: () => setMessage(null),
        onTapped: () => onTapped.current(),
        isSpeaking: () => Boolean(messageRef.current),
      }
    );
    return () => lifeRef.current.stop();
  }, []);

  useEffect(() => {
    if (!studentId) return undefined;
    let current = true;
    // Only decoration, so a failure leaves him as he is.
    loadStudy()
      .then((loaded) => current && setStudy(loaded))
      .catch(() => current && setStudy(false));
    return () => {
      current = false;
    };
  }, [studentId]);

  // After a login he waves and greets them by name, whatever their role. For a student he waits
  // to know their work and exams, because the greeting carries a message about them.
  const ready = !studentId || (study !== null && Boolean(exams));
  useEffect(() => {
    if (!name || !ready || !isGreetingDue()) return undefined;
    const greet = () => {
      setGreetingDue(false);
      const now = new Date();
      const personal = speaks ? personalMessage({ ...study, exams, now, phone: isPhone() }) : null;
      turnRef.current = 1;
      say(greetingMessage({ name, now, personal }));
    };
    // Tried again until he has said it: he may be picked up in the middle of his hop.
    const timer = setInterval(() => {
      if (!isGreetingDue()) clearInterval(timer);
      else if (!document.hidden) lifeRef.current.rouse('wave', greet);
    }, GREETING_CHECK);
    return () => clearInterval(timer);
  }, [name, ready, speaks, study, exams, say]);

  // The reminders he gives by himself, waking up for them, once the student is looking.
  useEffect(() => {
    if (!speaks) return undefined;
    const timer = setInterval(() => {
      const now = new Date();
      if (document.hidden || messageRef.current || isGreetingDue()) return;
      const situation = { ...study, exams, now, phone: isPhone() };
      if (!isReminderDue(lastReminder(studentId), now, examMessage(situation)?.urgent)) return;
      const next = reminderMessage({
        ...situation,
        turn: turnRef.current,
        practiceLines,
        heard: tipsHeard(studentId),
      });
      if (next.onlyWhenAsked) return;
      lifeRef.current.rouse('cheer', () => {
        turnRef.current += 1;
        say(next);
      });
    }, REMINDER_CHECK);
    return () => clearInterval(timer);
  }, [speaks, study, exams, studentId, practiceLines, say]);

  const fluff = study
    ? fluffFor(
        studyStreak(
          study.attempts.map((attempt) => attempt.submitted_at),
          new Date()
        )
      )
    : 0;

  const attempt = finished?.attempt;
  const results = finished?.results;
  useEffect(() => {
    if (!attempt || !results || hasReactedTo(attempt.id)) return undefined;
    let current = true;
    loadReaction(attempt, results).then((mood) => {
      if (!current) return;
      rememberReaction(attempt.id);
      lifeRef.current.react(mood);
    });
    return () => {
      current = false;
    };
  }, [attempt, results]);

  // The way to what he is talking about, unless they are already there.
  const onAction = {
    practice: practising ? null : onPractise,
    exam: viewingExams ? null : onExam,
  }[message?.action];

  // He is decorative: hidden from assistive technology and never a tab stop. What he says is not.
  return (
    <>
      <div ref={shadowRef} className="companion-shadow" aria-hidden="true" />
      <div ref={trailRef} className="companion-trail" aria-hidden="true" />
      <div
        ref={rootRef}
        className="companion"
        data-state="idle"
        data-fluff={fluff}
        aria-hidden="true"
      >
        <div className="companion-pose">
          <DrizzleArt />
        </div>
        <span className="companion-zzz">
          <i>z</i>
          <i>z</i>
        </span>
        <div ref={grabRef} className="companion-grab" />
      </div>
      <CompanionBubble
        message={message}
        speakerRef={rootRef}
        onAction={onAction}
        onClose={() => setMessage(null)}
      />
    </>
  );
}

const useCompanionOn = () => useSyncExternalStore(subscribeToCompanion, isCompanionOn, () => false);

// `finished` is a submitted attempt with its results: he reacts to it once. He only talks about
// practising and exams where `onPractise` and `onExam` are given, `practising` and `viewingExams`
// say they are already on that page, `exams` are their exam sessions (null while loading),
// and `name` lets him greet them after a login.
export default function Companion(props) {
  return useCompanionOn() ? <Drizzle {...props} /> : null;
}

export function CompanionSwitch() {
  const on = useCompanionOn();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label="Drizzle, your study cloud"
      className="theme-switch"
      onClick={() => setCompanionOn(!on)}
    >
      <span aria-hidden="true" />
    </button>
  );
}
