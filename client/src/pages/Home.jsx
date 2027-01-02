// import { useEffect, useRef, useState } from "react";
// import {
//   ArrowUpRight,
//   PhoneCall,
//   ShieldCheck,
//   Clock3,
//   Play,
//   Pause,
//   Plus,
//   Dot,
//   ChevronDown,
//   ChevronRight
// } from "lucide-react";


// /* ---------- Sample call data ---------- */
// const SAMPLE_CALLS = {
//   plumbing: {
//     label: "Plumbing",
//     jobTitle: "Water heater is leaking",
//     caller: "Avery: + (1) 527-315-****",
//     address: "18 Maple Lane",
//     note: "Today after 3 PM requested",
//     action: "Lee to call Avery back",
//     audio: "/audio/plumbing-call.mp3",
//     duration: "0:25",
//     transcript:
//       "“Hi, this is Avery at 18 Maple Lane. My water heater is leaking onto the garage floor. I’m available after 3 PM today—please have someone call me back.”",
//     nextStep:
//       "The receptionist captures the leak details, marks it as urgent, and texts the job to Lee with a callback reminder for after 3 PM.",
//   },
//   hvac: {
//     label: "HVAC",
//     jobTitle: "AC is blowing warm air",
//     caller: "Jordan: +(1) 503-939-****",
//     address: "42 Cedar Court",
//     note: "Home now — prefers morning",
//     action: "Dispatch requested for tomorrow AM",
//     audio: "/audio/hvac-call.mp3",
//     duration: "0:22",
//     transcript:
//       "“Our AC is running but only blowing warm air. We’re home today and would prefer a morning appointment tomorrow if possible.”",
//     nextStep:
//       "The receptionist logs the unit type, confirms the preferred window, and routes the ticket to the on-call HVAC technician.",
//   },
//   garage: {
//     label: "Garage doors",
//     jobTitle: "Garage door won’t close",
//     caller: "Morgan: +(1) 483-112-****",
//     address: "7 Birch Street",
//     note: "Door stuck halfway open",
//     action: "After-hours callback scheduled",
//     audio: "/audio/garage-call.mp3",
//     duration: "0:19",
//     transcript:
//       "“The garage door stopped halfway down and won’t move. We’re worried about leaving it open overnight.”",
//     nextStep:
//       "The receptionist flags it as an after-hours safety issue, captures the address, and schedules a priority callback.",
//   },
// };

// /* ---------- Reusable audio player ---------- */
// function CallAudioPlayer({ src, durationLabel }) {
//   const audioRef = useRef(null);
//   const [isPlaying, setIsPlaying] = useState(false);
//   const [progress, setProgress] = useState(0); // 0–100
//   const [currentTime, setCurrentTime] = useState(0);
//   const [duration, setDuration] = useState(0);

//   useEffect(() => {
//     const audio = audioRef.current;
//     if (!audio) return;

//     const onTime = () => {
//       setCurrentTime(audio.currentTime);
//       if (audio.duration && Number.isFinite(audio.duration)) {
//         setProgress((audio.currentTime / audio.duration) * 100);
//       }
//     };
//     const onMeta = () => {
//       if (audio.duration && Number.isFinite(audio.duration)) {
//         setDuration(audio.duration);
//       }
//     };
//     const onEnd = () => {
//       setIsPlaying(false);
//       setProgress(0);
//       setCurrentTime(0);
//     };

//     audio.addEventListener("timeupdate", onTime);
//     audio.addEventListener("loadedmetadata", onMeta);
//     audio.addEventListener("ended", onEnd);

//     return () => {
//       audio.removeEventListener("timeupdate", onTime);
//       audio.removeEventListener("loadedmetadata", onMeta);
//       audio.removeEventListener("ended", onEnd);
//     };
//   }, [src]);

//   const togglePlay = async () => {
//     const audio = audioRef.current;
//     if (!audio) return;
//     if (isPlaying) {
//       audio.pause();
//       setIsPlaying(false);
//     } else {
//       try {
//         await audio.play();
//         setIsPlaying(true);
//       } catch {
//         setIsPlaying(false);
//       }
//     }
//   };

//   const formatTime = (secs) => {
//     if (!Number.isFinite(secs) || secs <= 0) return durationLabel || "0:00";
//     const m = Math.floor(secs / 60);
//     const s = Math.floor(secs % 60).toString().padStart(2, "0");
//     return `${m}:${s}`;
//   };

//   return (
//     <div className="">
//       <audio ref={audioRef} src={src} preload="metadata" />

//       <div className="flex items-center gap-3">
//         <button
//           type="button"
//           onClick={togglePlay}
//           aria-label={isPlaying ? "Pause sample call" : "Play sample call"}
//           className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-yellow text-navy cursor-pointer"
//         >
//           {isPlaying ? <Pause size={16} /> : <Play size={16} className="ml-0.5 fill-navy" />}
//         </button>

//         <div className="flex-1">
//           <div className="flex items-center justify-between text-xs font-semibold text-navy">
//             <span>Hear the call</span>
//             <span className="text-slate-500 tabular-nums">
//               {isPlaying || currentTime > 0
//                 ? `${formatTime(currentTime)} / ${formatTime(duration || 25)}`
//                 : durationLabel || "0:25"}
//             </span>
//           </div>

//           {/* Progress bar */}
//           <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-navy">
//             <div
//               className="h-full rounded-full bg-yellow transition-[width] duration-150"
//               style={{ width: `${progress}%` }}
//             />
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }


// /* ---------- Main Home component ---------- */
// const Home = () => {
//   const [activeTrade, setActiveTrade] = useState("plumbing");
//   const [showTranscript, setShowTranscript] = useState(false);
//   const [showNextStep, setShowNextStep] = useState(false);

//   const call = SAMPLE_CALLS[activeTrade];

//   return (
//     <main className="">
//       {/* ---------- Hero ---------- */}
//       <section className="grid min-h-142.5 grid-cols-1 md:grid-cols-[1.1fr_0.9fr] items-center gap-8 md:gap-10 py-12 md:py-20">
//         {/* Left column */}
//         <div>
//           <h1 className="mb-4 md:mb-6 text-center md:text-left text-4xl md:text-5xl leading-tight tracking-tight text-navy lg:text-6xl">
//             Every call deserves a
//             <br />
//             <span className="">first response.</span>
//           </h1>

//           <p className="max-w-lg mx-auto md:mx-0 text-center md:text-left text-base leading-relaxed text-muted">
//             Meet the AI receptionist that answers your business calls, captures new
//             opportunities and helps your team stay focused on the work that matters.
//           </p>

//           <div className="mt-4 flex items-center justify-center md:justify-start gap-4 md:gap-6">
//             <a href="/register" className="inline-flex items-center gap-2 rounded-lg bg-yellow px-4 py-3 text-sm font-bold text-navy no-underline">
//               Get started 
//               <ArrowUpRight size={17} />
//             </a>
//             <a href="#how-it-works" className="flex items-center gap-2 text-sm font-bold text-navy no-underline">
//               How it works
//             </a>
//           </div>

//           {/* <div className="mt-10 max-w-md flex items-center gap-2 text-xs text-soft">
//             <ShieldCheck size={16} /> Built for service businesses. Designed around your
//             workflow. Always ready to answer.
//           </div> */}
//         </div>

//         {/* Right column — Sample call preview */}
//         <div className="relative grid min-h-97.5 place-items-center md:bg-cream/50 pb-2 md:pt-10 md:p-4 overflow-hidden rounded-3xl max-md:min-h-87.5" aria-label="Illustrative call activity card">
//           {/* Orbits */}
//           <div className="absolute h-80 w-80 rounded-full border border-orbit" />
//           <div className="absolute h-110 w-110 rounded-full border border-orbit" />

//           {/* Call card */}
//           <div className="relative z-10 w-full min-w-[80%] max-w-md rounded-3xl bg-navy p-6 pb-6.25 shadow-xl ring-1 ring-slate-200/70" aria-label="Sample AI receptionist call">
//             {/* Industry tabs */}
//             <div className="relative z-10 mb-4 w-fit mx-auto md:mx-0 flex items-center justify-center md:justify-start rounded-full bg-slate-100 p-1">
//               {Object.entries(SAMPLE_CALLS).map(([key, item]) => (
//                 <button
//                   key={key}
//                   type="button"
//                   onClick={() => {
//                     setActiveTrade(key);
//                     setShowTranscript(false);
//                     setShowNextStep(false);
//                   }}
//                   className={`rounded-full px-4 py-2 text-xs transition font-alt text-nowrap ${
//                     activeTrade === key
//                       ? "bg-navy text-white shadow font-bold"
//                       : "text-slate-600 hover:text-slate-900 hover:bg-navy/10 font-medium"
//                   }`}
//                 >
//                   {item.label}
//                 </button>
//               ))}
//             </div>
//             {/* Card header */}
//             <div className="hidden md:flex items-center justify-between font-alt">
//               <div className="flex items-center justify-between text-[10.5px] tracking-widest text-cream">
//                 <span className="mr-2 mb-px inline-block h-2 w-2 rounded-full bg-yellow" />
//                 AI-POWERED RECEPTIONIST
//               </div>
//               <div className="flex items-center gap-2 text-cream text-[11px]">
//                 24 / 7
//               </div>
//             </div>

//             {/* Job details */}
//             <div className="mt-4">
//               <h3 className="font-alt text-xl font-bold text-white">
//                 {call.jobTitle}
//               </h3>
//               <p className="mt-2 text-sm text-slate-100 no-underline@">{call.caller}</p>
//               <p className="mt-0.5 text-sm text-slate-100 no-underline!">{call.address}</p>

//               <div className="mt-4 space-y-1">
//                 <p className="text-sm font-semibold text-gray-500">{call.note}</p>
//                 <p className="text-sm font-semibold text-white">{call.action}</p>
//               </div>
//             </div>

//             <div className="mt-4 flex flex-col w-full rounded-xl p-2.5 pr-3 border border-cream bg-slate-200">
//               {/* Audio player */}
//               <CallAudioPlayer
//                 key={activeTrade} // resets player state when tab changes
//                 src={call.audio}
//                 durationLabel={call.duration}
//               />

//               {/* Transcript toggle */}
//               <button
//                 type="button"
//                 onClick={() => setShowTranscript((v) => !v)}
//                 className="mt-4 flex w-full items-center justify-between text-xs text-navy transition hover:text-slate-500"
//               >
//                 <span className="flex items-center gap-2">
//                   <Dot size={12} strokeWidth={8} className={`fill-navy transition-all duration-100 ${showTranscript ? "rotate-90" : ""}`} />
//                   Transcript
//                 </span>
//                 <ChevronRight size={14} className={`transition-transform ${showTranscript ? "rotate-90" : ""}`} />
//               </button>

//               {showTranscript && (
//                 <p className="mt-2 rounded-lg bg-white p-3 text-xs leading-relaxed text-slate-500">
//                   {call.transcript}
//                 </p>
//               )}

//               {/* What happens next toggle */}
//               <button
//                 type="button"
//                 onClick={() => setShowNextStep((v) => !v)}
//                 className="mt-4 flex w-full items-center justify-between text-xs text-navy transition hover:text-slate-500"
//               >
//                 <span className="flex items-center gap-2">
//                   <Dot size={12} strokeWidth={8} className={`fill-navy transition-all duration-100 ${showNextStep ? "rotate-90" : ""}`} />
//                   What happens next?
//                 </span>
//                 <ChevronRight size={14} className={`transition-transform ${showNextStep ? "rotate-90" : ""}`} />
//               </button>

//               {showNextStep && (
//                 <p className="mt-2.5 rounded-lg bg-white p-3 text-xs leading-relaxed text-slate-600">
//                   {call.nextStep}
//                 </p>
//               )}
//             </div>
//           </div>

//           <p className="relative z-10 mt-3 text-center text-[11px] text-slate-400">
//             Real sample from an AI-answered call · no setup required
//           </p>
//         </div>
//       </section>


//       {/* ---------- Trust strip ---------- */}
//       <section id="product" className="flex items-center justify-center gap-6 bg-strip py-6 text-xs font-bold font-alt tracking-widest text-strip-text max-md:flex-wrap max-md:gap-3 max-md:text-[11px]">
//         <span>ONE RECEPTIONIST</span>
//         <i className="h-1 w-1 rounded-full bg-yellow" />
//         <span>MORE CALLS ANSWERED</span>
//         <i className="h-1 w-1 rounded-full bg-yellow" />
//         <span>BETTER CUSTOMER HANDOFFS</span>
//       </section>



//       <section className="text-center">
//         <h2 className="text-xl"> What is First Ring Support? </h2>
//         <video>
//           {/* <source src="" alt={} className="" /> */}
//         </video>
//       </section>

      

//       {/* ---------- Intro ---------- */}
//       <section id="how-it-works" className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end md:p-8 pt-16">
//         <div>
//           <span className="text-[11px] font-extrabold font-alt tracking-widest text-kicker">HOW IT WORKS</span>
//           <h2 className="mt-4 font-display text-4xl font-extrabold leading-tight tracking-tight">
//             {/* From first ring */}
//             From customer's call
//             to the next step.
//           </h2>
//         </div>
//         <p className="text-sm leading-relaxed text-muted">
//           First Ring Support helps businesses handle inbound calls with an AI
//           receptionist that follows your instructions, captures the details and routes
//           the conversation to the proper next step.
//         </p>
//       </section>

//       {/* ---------- Feature grid ---------- */}
//       <section id="integrations" className="grid grid-cols-3 gap-5 pb-24 pt-5 max-md:grid-cols-1 max-md:pb-16">
//         <article className="rounded-2xl border border-line p-7">
//           <PhoneCall className="h-6 w-6 text-gold mb-2" />
//           <h3 className="font-display text-lg font-bold">Answer every opportunity</h3>
//           <p className="text-sm leading-relaxed text-muted">
//             Handle incoming enquiries and after-hours calls with a receptionist configured for your business.
//           </p>
//         </article>

//         <article className="rounded-2xl border border-line p-7">
//           <ShieldCheck className="h-6 w-6 text-gold mb-2" />
//           <h3 className="font-display text-lg font-bold">Stay in control</h3>
//           <p className="text-sm leading-relaxed text-muted">
//             Set the information your receptionist can use and define when a person should take over.
//           </p>
//         </article>

//         <article className="rounded-2xl border border-line p-7">
//           <Clock3 className="h-6 w-6 text-gold mb-2" />
//           <h3 className="font-display text-lg font-bold">Keep work moving</h3>
//           <p className="text-sm leading-relaxed text-muted">
//             Capture customer details and connect supported workflows with the tools your team already uses.
//           </p>
//         </article>
//       </section>
//     </main>
//   );
// }
// export default Home;















import { useState, useEffect, useRef } from "react";
import { Link, useOutletContext } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  Check,
  ChevronDown,
  Clock3,
  Headset,
  MapPin,
  MessageSquareText,
  PhoneCall,
  ShieldCheck,
  Wrench,
  Dot,
  ChevronRight,
  Play,
  Pause,
} from "lucide-react";

const callExamples = {
  plumbing: {
    label: "Plumbing",
    title: "A leaking water heater",
    detail: "The caller shares the address and asks for a callback after 3 PM.",
    next: "Capture the service need and preferred callback window.",
  },
  heating: {
    label: "Heating & cooling",
    title: "An air conditioner blowing warm air",
    detail: "The caller explains what is happening and when someone is available.",
    next: "Collect the details your team needs to follow up.",
  },
  garage: {
    label: "Garage doors",
    title: "A garage door stuck open",
    detail: "The caller describes the problem and asks what to do next.",
    next: "Follow your approved guidance or route the caller to a person.",
  },
};

const faqs = [
  {
    question: "What does the AI receptionist do?",
    answer:
      "It answers calls using the business information and instructions you approve, gathers the details you request, and follows your configured handoff rules. It should not invent prices, availability, or policies.",
  },
  {
    question: "Can I keep my existing business number?",
    answer:
      "The setup flow supports a forwarding checklist for an existing number. Forwarding behavior depends on your carrier, and a business-reported test is not treated as provider verification.",
  },
  {
    question: "Does it book jobs automatically?",
    answer:
      "No. First Ring Support is designed to capture and route enquiries. A request is not represented as a confirmed job or appointment unless an authorized system confirms it.",
  },
  {
    question: "Is Jobber connected today?",
    answer:
      "Jobber is the planned primary integration. The connection and supported sync workflows are still being built, so the site does not claim that a live Jobber connection is available yet.",
  },
];

function SectionHeading({ eyebrow, title, description, centered = false }) {
  return (
    <div className={centered ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <p className="text-[11px] font-extrabold tracking-[0.18em] text-gold">{eyebrow}</p>
      <h2 className="mt-2.5 text-3xl leading-tight tracking-tight text-navy sm:text-4xl md:text-5xl">
        {title}
      </h2>
      {description && (
        <p className="mt-4 text-base leading-7 text-muted">{description}</p>
      )}
    </div>
  );
}



/* ---------- Sample call data ---------- */
const SAMPLE_CALLS = {
  plumbing: {
    label: "Plumbing",
    jobTitle: "Water heater is leaking",
    caller: "Avery: + (1) 527-315-****",
    address: "18 Maple Lane",
    note: "Today after 3 PM requested",
    action: "Lee to call Avery back",
    audio: "/audio/plumbing-call.mp3",
    duration: "0:25",
    transcript:
      "“Hi, this is Avery at 18 Maple Lane. My water heater is leaking onto the garage floor. I’m available after 3 PM today—please have someone call me back.”",
    nextStep:
      "The receptionist captures the leak details, marks it as urgent, and texts the job to Lee with a callback reminder for after 3 PM.",
  },
  hvac: {
    label: "HVAC",
    jobTitle: "AC is blowing warm air",
    caller: "Jordan: +(1) 503-939-****",
    address: "42 Cedar Court",
    note: "Home now — prefers morning",
    action: "Dispatch requested for tomorrow AM",
    audio: "/audio/hvac-call.mp3",
    duration: "0:22",
    transcript:
      "“Our AC is running but only blowing warm air. We’re home today and would prefer a morning appointment tomorrow if possible.”",
    nextStep:
      "The receptionist logs the unit type, confirms the preferred window, and routes the ticket to the on-call HVAC technician.",
  },
  garage: {
    label: "Garage doors",
    jobTitle: "Garage door won’t close",
    caller: "Morgan: +(1) 483-112-****",
    address: "7 Birch Street",
    note: "Door stuck halfway open",
    action: "After-hours callback scheduled",
    audio: "/audio/garage-call.mp3",
    duration: "0:19",
    transcript:
      "“The garage door stopped halfway down and won’t move. We’re worried about leaving it open overnight.”",
    nextStep:
      "The receptionist flags it as an after-hours safety issue, captures the address, and schedules a priority callback.",
  },
};

/* ---------- Reusable audio player ---------- */
function CallAudioPlayer({ src, durationLabel }) {
  const audioRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0); // 0–100
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTime = () => {
      setCurrentTime(audio.currentTime);
      if (audio.duration && Number.isFinite(audio.duration)) {
        setProgress((audio.currentTime / audio.duration) * 100);
      }
    };
    const onMeta = () => {
      if (audio.duration && Number.isFinite(audio.duration)) {
        setDuration(audio.duration);
      }
    };
    const onEnd = () => {
      setIsPlaying(false);
      setProgress(0);
      setCurrentTime(0);
    };

    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("loadedmetadata", onMeta);
    audio.addEventListener("ended", onEnd);

    return () => {
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("loadedmetadata", onMeta);
      audio.removeEventListener("ended", onEnd);
    };
  }, [src]);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    }
  };

  const formatTime = (secs) => {
    if (!Number.isFinite(secs) || secs <= 0) return durationLabel || "0:00";
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  return (
    <div className="">
      <audio ref={audioRef} src={src} preload="metadata" />

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={isPlaying ? "Pause sample call" : "Play sample call"}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-yellow text-navy cursor-pointer"
        >
          {isPlaying ? <Pause size={16} /> : <Play size={16} className="ml-0.5 fill-navy" />}
        </button>

        <div className="flex-1">
          <div className="flex items-center justify-between text-xs font-semibold text-navy">
            <span>Hear the call</span>
            <span className="text-slate-500 tabular-nums">
              {isPlaying || currentTime > 0
                ? `${formatTime(currentTime)} / ${formatTime(duration || 25)}`
                : durationLabel || "0:25"}
            </span>
          </div>

          {/* Progress bar */}
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-navy">
            <div
              className="h-full rounded-full bg-yellow transition-[width] duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function Home() {
  const [activeTrade, setActiveTrade] = useState("plumbing");
  const [showTranscript, setShowTranscript] = useState(false);
  const [showNextStep, setShowNextStep] = useState(false);

  const call = SAMPLE_CALLS[activeTrade];
  const [activeExample, setActiveExample] = useState("plumbing");
  // const call = callExamples[activeExample];

    const { setHideContainer } = useOutletContext();

  useEffect(() => {
    setHideContainer(true);

    return () => {
      setHideContainer(false);
    };
  }, [setHideContainer]);

  return (
    <main>
      {/* ---------- Hero ---------- */}
      <section className="container grid min-h-142.5 grid-cols-1 md:grid-cols-[1.1fr_0.9fr] items-center gap-8 md:gap-10 py-12 md:py-20">
        {/* Left column */}
        <div>
          <h1 className="mb-4 md:mb-6 text-center md:text-left text-4xl md:text-5xl leading-tight tracking-tight text-navy lg:text-6xl">
            Every call deserves a
            <br />
            <span className="">first response.</span>
          </h1>

          <p className="max-w-lg mx-auto md:mx-0 text-center md:text-left text-base leading-relaxed text-muted">
            Meet the AI receptionist that answers your business calls, captures new
            opportunities and helps your team stay focused on the work that matters.
          </p>

          <div className="mt-4 flex items-center justify-center md:justify-start gap-4 md:gap-6">
            <a href="/register" className="inline-flex items-center gap-2 rounded-lg bg-yellow px-4 py-3 text-sm font-bold text-navy no-underline">
              Get started 
              <ArrowUpRight size={17} />
            </a>
            <a href="#how-it-works" className="flex items-center gap-2 text-sm font-bold text-navy no-underline">
              How it works
            </a>
          </div>

          {/* <div className="mt-10 max-w-md flex items-center gap-2 text-xs text-soft">
            <ShieldCheck size={16} /> Built for service businesses. Designed around your
            workflow. Always ready to answer.
          </div> */}
        </div>

        {/* Right column — Sample call preview */}
        <div className="relative grid min-h-97.5 place-items-center md:bg-cream/50 pb-2 md:pt-10 md:p-4 overflow-hidden rounded-3xl max-md:min-h-87.5" aria-label="Illustrative call activity card">
          {/* Orbits */}
          <div className="absolute h-80 w-80 rounded-full border border-orbit" />
          <div className="absolute h-110 w-110 rounded-full border border-orbit" />

          {/* Call card */}
          <div className="relative z-10 w-full min-w-[80%] max-w-md rounded-3xl bg-navy p-6 pb-6.25 shadow-xl ring-1 ring-slate-200/70" aria-label="Sample AI receptionist call">
            <div className="hidden absolute -right-3 -top-3 md:grid h-12 w-12 place-items-center rounded-2xl bg-yellow text-navy shadow-sm">
              <PhoneCall size={21} />
            </div>
            {/* Industry tabs */}
            <div className="relative z-10 mb-4 w-fit mx-auto md:mx-0 flex items-center justify-center md:justify-start rounded-full bg-slate-100 p-1">
              {Object.entries(SAMPLE_CALLS).map(([key, item]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setActiveTrade(key);
                    setShowTranscript(false);
                    setShowNextStep(false);
                  }}
                  className={`rounded-full px-4 py-2 text-xs transition font-alt text-nowrap ${
                    activeTrade === key
                      ? "bg-navy text-white shadow font-bold"
                      : "text-slate-600 hover:text-slate-900 hover:bg-navy/10 font-medium"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            {/* Card header */}
            <div className="hidden md:flex items-center justify-between font-alt">
              <div className="flex items-center justify-between font-light text-[10.5px] tracking-widest text-cream">
                <span className="mr-2 mb-px inline-block h-2 w-2 rounded-full bg-yellow" />
                <span> 24/7 {" "} {" "} <span className="font-normal"> AI-POWERED RECEPTIONIST </span> </span>
              </div>
              <div className="flex items-center gap-2 text-cream text-[11px]">
                
              </div>
            </div>

            {/* Job details */}
            <div className="mt-4">
              <h3 className="font-alt text-xl font-bold text-white">
                {call.jobTitle}
              </h3>
              <p className="mt-2 text-sm text-slate-100 no-underline@">{call.caller}</p>
              <p className="mt-0.5 text-sm text-slate-100 no-underline!">{call.address}</p>

              <div className="mt-4 space-y-1">
                <p className="text-sm font-semibold text-gray-500">{call.note}</p>
                <p className="text-sm font-semibold text-white">{call.action}</p>
              </div>
            </div>

            <div className="mt-4 flex flex-col w-full rounded-xl p-2.5 pr-3 border border-cream bg-slate-200">
              {/* Audio player */}
              <CallAudioPlayer
                key={activeTrade} resets player state when tab changes
                src={call.audio}
                durationLabel={call.duration}
              />

              {/* Transcript toggle */}
              <button
                type="button"
                onClick={() => setShowTranscript((v) => !v)}
                className="mt-4 flex w-full items-center justify-between text-xs text-navy transition hover:text-slate-500"
              >
                <span className="flex items-center gap-2">
                  <Dot size={12} strokeWidth={8} className={`fill-navy transition-all duration-100 ${showTranscript ? "rotate-90" : ""}`} />
                  Transcript
                </span>
                <ChevronRight size={14} className={`transition-transform ${showTranscript ? "rotate-90" : ""}`} />
              </button>

              {showTranscript && (
                <p className="mt-2 rounded-lg bg-white p-3 text-xs leading-relaxed text-slate-500">
                  {call.transcript}
                </p>
              )}

              {/* What happens next toggle */}
              <button
                type="button"
                onClick={() => setShowNextStep((v) => !v)}
                className="mt-4 flex w-full items-center justify-between text-xs text-navy transition hover:text-slate-500"
              >
                <span className="flex items-center gap-2">
                  <Dot size={12} strokeWidth={8} className={`fill-navy transition-all duration-100 ${showNextStep ? "rotate-90" : ""}`} />
                  What happens next?
                </span>
                <ChevronRight size={14} className={`transition-transform ${showNextStep ? "rotate-90" : ""}`} />
              </button>

              {showNextStep && (
                <p className="mt-2.5 rounded-lg bg-white p-3 text-xs leading-relaxed text-slate-600">
                  {call.nextStep}
                </p>
              )}
            </div>
          </div>

          <p className="relative z-10 mt-3 text-center text-[11px] text-slate-400">
            Real sample from an AI-answered call · no setup required
          </p>
        </div>
      </section>


      {/* <section className="grid items-center gap-12 py-14 md:min-h-[620px] md:grid-cols-[1.02fr_0.98fr] md:py-20">
        <div>
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-strip px-3 py-1.5 text-xs font-bold text-navy">
            <span className="h-2 w-2 rounded-full bg-green" />
            Built for home-service teams
          </p>
          <h1 className="max-w-2xl font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-navy sm:text-5xl lg:text-6xl">
            Every call deserves a first response.
          </h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-muted sm:text-lg">
            Give callers a helpful first point of contact. First Ring Support
            answers with your approved business information, captures the
            details your team needs, and follows your handoff rules.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-lg bg-yellow px-5 py-3 text-sm font-extrabold text-navy no-underline transition hover:brightness-95"
            >
              Get started <ArrowUpRight size={17} />
            </Link>
            <a
              href="#how-it-works"
              className="inline-flex items-center gap-2 rounded-lg px-3 py-3 text-sm font-bold text-navy no-underline hover:bg-strip"
            >
              See how it works <ArrowRight size={16} />
            </a>
          </div>
          <p className="mt-5 text-xs leading-5 text-muted">
            Configure your receptionist and phone setup before activation.
          </p>
        </div>

        <div className="relative mx-auto w-full max-w-xl rounded-[2rem] border border-line bg-[#f7f9fb] p-4 shadow-sm sm:p-7">
          <div className="absolute -right-3 -top-3 grid h-12 w-12 place-items-center rounded-2xl bg-yellow text-navy shadow-sm">
            <PhoneCall size={21} />
          </div>
          <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-muted">Illustrative call flow</p>
              <p className="mt-1 font-display text-lg font-extrabold text-navy">A call becomes a clear next step</p>
            </div>
            <span className="rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-muted">Example</span>
          </div>
          <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Choose an example service call">
            {Object.entries(callExamples).map(([key, example]) => (
              <button
                key={key}
                type="button"
                aria-pressed={activeExample === key}
                onClick={() => setActiveExample(key)}
                className={`rounded-full px-3.5 py-2 text-xs font-bold transition ${
                  activeExample === key
                    ? "bg-navy text-white"
                    : "bg-white text-muted ring-1 ring-line hover:text-navy"
                }`}
              >
                {example.label}
              </button>
            ))}
          </div>
          <div className="mt-5 rounded-2xl bg-navy p-5 text-white sm:p-6">
            <div className="flex items-start gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 text-yellow">
                <MessageSquareText size={19} />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-white/60">Caller needs help with</p>
                <h3 className="mt-1 text-lg font-bold">{call.title}</h3>
                <p className="mt-2 text-sm leading-6 text-white/75">{call.detail}</p>
              </div>
            </div>
            <div className="mt-5 flex items-start gap-3 rounded-xl border border-white/10 bg-white/6 p-4">
              <Check size={17} className="mt-0.5 shrink-0 text-yellow" />
              <p className="text-sm leading-6 text-white/90">{call.next}</p>
            </div>
          </div>
          <p className="mt-4 text-center text-xs leading-5 text-muted">
            Illustrative workflow. Actual responses follow the information and
            settings approved by each business.
          </p>
        </div>
      </section> */}




      {/* ---------- Trust strip ---------- */}
      {/* <section id="product" className="flex items-center justify-center gap-6 bg-strip py-6 text-xs font-bold font-alt tracking-widest text-strip-text max-md:flex-wrap max-md:gap-3 max-md:text-[11px]">
        <span>ONE RECEPTIONIST</span>
        <i className="h-1 w-1 rounded-full bg-yellow" />
        <span>MORE CALLS ANSWERED</span>
        <i className="h-1 w-1 rounded-full bg-yellow" />
        <span>BETTER CUSTOMER HANDOFFS</span>
      </section> */}



      <section aria-label="Product principles" className="bg-strip border-y-0 border-line py-4">
        <div className="container grid gap-3 sm:grid-cols-3 sm:gap-6">
          {[
            [PhoneCall, "More Calls Answered", "A receptionist configured for your business"],
            [ShieldCheck, "Approved Information", "Answers grounded in your saved knowledge"],
            [Headset, "Clear & Better Handoffs", "Escalation rules your team can review"],
          ].map(([Icon, title, copy]) => {
            void Icon;
            return (
              <div key={title} className="flex items-center gap-3 px-1 py-2">
                <Icon size={22} className="shrink-0 text-gold" />
                <div>
                  <p className="text-sm font-extrabold text-navy">{title}</p>
                  <p className="mt-0.5 text-xs leading-5 text-muted">{copy}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>




      {/* ---------- How It Works ---------- */}
      <section id="how-it-works" className="container grid gap-10 md:grid-cols-[0.85fr_1.15fr] py-20 md:py-24">
        <SectionHeading
          eyebrow="HOW IT WORKS"
          title="From the first ring to a useful handoff."
          // title="From customer's call to the next step."
          description="Set up the business context first. Your receptionist can then follow those instructions when callers need help."
        />
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            ["01", "Set up your business", "Add your services, hours, approved answers, and call preferences."],
            ["02", "Choose your phone path", "Provision a new eligible number or follow the checklist for an existing number."],
            ["03", "Test before activation", "Place a provider-authorized test call and review the result before going live."],
          ].map(([number, title, copy]) => (
            <article key={number} className="rounded-2xl border border-line bg-white p-5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-cream text-sm font-extrabold text-navy">{number}</span>
              <h3 className="mt-5 font-display text-base font-extrabold text-navy">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted">{copy}</p>
            </article>
          ))}
        </div>
      </section>


      <section id="features" className="max-w-screen-2xl! lg:px-12 sm:px-8 px-0 mx-auto">
        <div className="container bg-strip rounded-3xl p-5 pt-10 md:pt-24">
          <SectionHeading
            eyebrow="MADE FOR REAL CALLS"
            title="Helpful on the phone. Clear for your team."
            description="Configure what the receptionist can answer, what information to collect, and when a person should take over."
            centered
          />
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {[
              [MessageSquareText, "Your business knowledge", "Save services, FAQs, policies, and other approved details. The receptionist uses that content to answer callers."],
              [MapPin, "Your coverage and hours", "Set operating hours and service areas so callers get guidance that matches your business setup."],
              [Headset, "Human handoff rules", "Choose when to escalate, what information to capture, and what fallback message to use."],
              [PhoneCall, "Phone setup options", "Work through new-number setup or a carrier-specific forwarding checklist for an existing number."],
              [CalendarClock, "Test and activation gates", "Review the saved configuration and place a test call before the workspace can be activated."],
              [ShieldCheck, "Workspace access", "Invite team members and give each role access to the operations they need."],
            ].map(([Icon, title, copy]) => {
              void Icon;
              return (
                <article key={title} className="rounded-2xl border border-line bg-white p-6">
                  <Icon size={22} className="text-gold" />
                  <h3 className="mt-4 font-display text-base font-extrabold text-navy">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted">{copy}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>


      <section id="industries" className="container grid gap-10 py-20 md:grid-cols-[0.8fr_1.2fr] md:py-24">
        <SectionHeading
          eyebrow="HOME SERVICES"
          title="Built around the calls your team already gets."
          description="Start with the work patterns of home-service businesses: describe the issue, capture the location, and agree on a safe next step."
        />
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            [Wrench, "Plumbing", "Leaks, repairs, water heaters, and service requests."],
            [Clock3, "Heating & cooling", "Equipment issues, service areas, and callback preferences."],
            [MapPin, "Garage doors", "Door problems, caller locations, and requested follow-up."],
            [Headset, "Other local services", "Configure your own approved services and call instructions."],
          ].map(([Icon, title, copy]) => {
            void Icon;
            return (
              <article key={title} className="flex gap-4 rounded-2xl border border-line p-5">
                <Icon size={20} className="mt-1 shrink-0 text-gold" />
                <div>
                  <h3 className="font-extrabold text-navy">{title}</h3>
                  <p className="mt-1 text-sm leading-6 text-muted">{copy}</p>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section id="integrations" className="container">
        <div className="grid gap-8 rounded-2xl md:rounded-3xl bg-navy p-7 text-white sm:p-10 md:grid-cols-[1fr_auto] md:items-center">
          <div className="max-w-2xl">
            <p className="text-xs font-extrabold tracking-[0.18em] text-yellow">INTEGRATIONS</p>
            <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight sm:text-4xl">Designed to fit the tools your team uses.</h2>
            <p className="mt-4 text-sm leading-7 text-white/70">
              Jobber is the planned primary field-service integration. Its connection and supported sync workflows are still in development; no live sync is offered yet.
            </p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/6 px-6 py-5 md:min-w-48">
            <p className="font-display text-xl font-extrabold">Jobber</p>
            <p className="mt-1 text-xs text-white/60">Planned integration</p>
            <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-white/80">
              In development
            </span>
          </div>
        </div>  
      </section>


      <section id="faq" className="container grid gap-10 border-t border-line py-20 md:grid-cols-[0.75fr_1.25fr] md:py-24">
        <SectionHeading
          eyebrow="COMMON QUESTIONS"
          title="Know what to expect."
          description="A clear setup starts with clear limits and honest status."
        />
        <div className="divide-y divide-line rounded-2xl border border-line px-5">
          {faqs.map((faq) => (
            <details key={faq.question} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold text-navy">
                {faq.question}
                <ChevronDown size={18} className="shrink-0 transition-transform group-open:rotate-180" />
              </summary>
              <p className="max-w-2xl pt-3 text-sm leading-6 text-muted">{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="overflow-hidden rounded-t-4xl bg-cream px-6 py-12 text-center sm:px-10 md:py-16">
        <p className="text-xs font-extrabold tracking-[0.18em] text-gold">YOUR NEXT STEP</p>
        <h2 className="mx-auto mt-3 max-w-2xl font-display text-3xl font-extrabold leading-tight text-navy sm:text-4xl">
          Build a receptionist around the way your business works.
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-muted">
          Add your business details, review the phone setup options, and test the receptionist before activation.
        </p>
        <Link to="/register" className="mt-7 inline-flex items-center gap-2 rounded-lg bg-navy px-5 py-3 text-sm font-extrabold text-white no-underline hover:bg-navy/90">
          Create your workspace <ArrowRight size={16} />
        </Link>
      </section>
    </main>
  );
}

export default Home;
