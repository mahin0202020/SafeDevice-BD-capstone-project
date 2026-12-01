"use client";
import { useEffect, useState } from "react";

const SCENES = [
  {
    step: 1,
    tag: "The Market Problem",
    bnTitle: "বাংলাদেশের সেকেন্ড-হ্যান্ড ডিভাইস বাজারের ঝুঁকি",
    bnText: "প্রতিদিন হাজার হাজার মানুষ ব্যবহৃত মোবাইল ও ল্যাপটপ কেনেন, কিন্তু কেনার আগে ডিভাইসটি হারানো বা চুরি হওয়া কি না তা যাচাইয়ের কোনো সহজ উপায় নেই।",
    enSubtitle: "Thousands buy used phones and laptops daily in Bangladesh without an accessible way to check whether a device was reported lost or stolen.",
  },
  {
    step: 2,
    tag: "How Stolen Phones Resell",
    bnTitle: "চুরি হওয়া ফোন কীভাবে রিসেল মার্কেটে ঢোকে",
    bnText: "চুরি বা ছিনতাই হওয়া ফোন দ্রুত ফ্যাক্টরি রিসেট করে অন্য এলাকার দোকানে বা অনলাইন মার্কেটপ্লেসে কম দামে বিক্রি করা হয়—ফলে সাধারণ ক্রেতারা অজান্তেই আইনি ঝামেলায় পড়েন।",
    enSubtitle: "Stolen devices are factory-reset and resold in other areas or online marketplaces, unknowingly exposing honest buyers to financial loss and legal risk.",
  },
  {
    step: 3,
    tag: "SafeDevice BD Solution",
    bnTitle: "SafeDevice BD-এর সমন্বিত সমাধান",
    bnText: "SafeDevice BD একটি AI-সহায়তাযুক্ত ভেরিফিকেশন প্ল্যাটফর্ম যেখানে IMEI চেক, জিডি স্ক্রিনিং, লোকেশন অ্যালার্ট, এবং ওনারশিপ ট্রান্সফার একসাথে কাজ করে।",
    enSubtitle: "SafeDevice BD combines mandatory login, IMEI verification, AI-assisted GD screening, location-based alerts, and ownership transfer tracking.",
  },
  {
    step: 4,
    tag: "Mandatory Registration",
    bnTitle: "নিরাপদ অ্যাকাউন্ট ও বাধ্যতামূলক লগইন",
    bnText: "লগইন ছাড়া কেউ IMEI চেক করতে পারে না। প্রতিটি সার্চ অ্যাকাউন্টের সাথে লগ হয় যাতে অপব্যবহার রোধ করা যায় এবং রোল-বেজড সিকিউরিটি বজায় থাকে।",
    enSubtitle: "Mandatory authentication ensures every lookup is accountable and protected by Supabase Auth and PostgreSQL Row Level Security.",
  },
  {
    step: 5,
    tag: "Lost Device Reporting",
    bnTitle: "হারানো বা চুরি হওয়া ডিভাইস রিপোর্ট",
    bnText: "ডিভাইস হারালে মালিক বাংলাদেশ পুলিশের অনলাইন জিডি করার পর মোবাইল/ল্যাপটপের IMEI বা সিরিয়াল নম্বর, এলাকা ও জিডি নম্বরসহ SafeDevice BD-তে রিপোর্ট করেন।",
    enSubtitle: "After filing an Online GD with Bangladesh Police, the owner submits the device IMEI/serial, incident area, and GD details on SafeDevice BD.",
  },
  {
    step: 6,
    tag: "GD PDF Upload",
    bnTitle: "অনলাইন জিডি PDF আপলোড ও গোপনীয়তা সুরক্ষা",
    bnText: "ইউজার gd.police.gov.bd থেকে প্রিন্ট করা জিডি PDF আপলোড করেন। ভিকটিমের এনআইডি, মোবাইল নম্বর ও ঠিকানা কখনোই পাবলিকলি দেখানো হয় না।",
    enSubtitle: "Users upload their Online GD PDF from gd.police.gov.bd. Victim NID, phone numbers, and home addresses are redacted and never exposed publicly.",
  },
  {
    step: 7,
    tag: "OCR & AI Screening",
    bnTitle: "OCR ও AI ডকুমেন্ট স্ক্রিনিং",
    bnText: "আমাদের Python স্ক্রিনিং ইঞ্জিন জিডি নম্বর, ট্র্যাকিং নম্বর, থানা ও তারিখ বের করে এবং PDF মেটাডেটা, ফন্ট, QR ও এডিটিং সিগন্যাল পরীক্ষা করে অ্যাডমিনের কাছে পাঠায়।",
    enSubtitle: "Our Python screening pipeline extracts GD fields, checks PDF metadata, fonts, QR links, and editing signals, and sends explainable findings for admin review.",
  },
  {
    step: 8,
    tag: "IMEI Verification",
    bnTitle: "কেনার আগে IMEI যাচাই",
    bnText: "ক্রেতা দোকানে বসে *#06# ডায়াল করে ১৫ সংখ্যার IMEI চেক করেন। সিস্টেম লুহন ভ্যালিডেশন ও HMAC হ্যাশ ম্যাচিং করে ঝুঁকির অবস্থা দেখায়।",
    enSubtitle: "Before paying, buyers dial *#06# and check the 15-digit IMEI. The system validates Luhn checksums, matches HMAC-hashed records, and logs search activity.",
  },
  {
    step: 9,
    tag: "Location-Based Warning",
    bnTitle: "এলাকা-ভিত্তিক সতর্কতা (যেমন: টঙ্গী, উত্তরা, মিরপুর)",
    bnText: "যদি টঙ্গী, গাজীপুরে হারানো কোনো ভেরিফায়েড ফোনের IMEI কেউ চেক করে, তবে সাথে সাথে এলাকার নাম, রিপোর্টের তারিখ ও করণীয়সহ লাল সতর্কবার্তা দেখাবে।",
    enSubtitle: "When a verified IMEI matches a report from Tongi, Gazipur (or Uttara/Mirpur), buyers immediately see a red area-linked warning and safe next steps.",
  },
  {
    step: 10,
    tag: "Admin Verification",
    bnTitle: "অ্যাডমিন ম্যানুয়াল ভেরিফিকেশন ও অডিট",
    bnText: "AI একা কোনো জিডিকে আসল বা নকল ঘোষণা করে না। প্রতিটি রিপোর্ট ও ওনারশিপ ট্রান্সফার অ্যাডমিন যাচাই করেন এবং প্রতিটি ধাপ অডিট লগে সংরক্ষিত থাকে।",
    enSubtitle: "AI never declares a GD officially genuine or fake. Authorized admins review reports, monitor search activity, and maintain immutable audit logs.",
  },
  {
    step: 11,
    tag: "Recovery Support",
    bnTitle: "ডিভাইস উদ্ধার ও ভিকটিম হেল্প সেন্টার",
    bnText: "ভিকটিম হেল্প সেন্টারে অনলাইন জিডি গাইড, প্রমাণপত্রের চেকলিস্ট এবং কাছাকাছি থানার ম্যাপ রয়েছে। ডিভাইস ফেরত পেলে মালিক সেটি Recovered হিসেবে মার্ক করতে পারেন।",
    enSubtitle: "Our Victim Help Center guides users through Online GD filing and nearby police stations, and owners can mark verified devices as Recovered once returned.",
  },
];

export default function ExplainerSection({ compact = false }: { compact?: boolean }) {
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [embedUrl, setEmbedUrl] = useState("");
  const [activeEmbed, setActiveEmbed] = useState<string | null>(null);

  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % SCENES.length), 5500);
    return () => clearInterval(t);
  }, [playing]);

  const scene = SCENES[idx];

  return (
    <section className="rounded-xl border border-navy/15 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-verified">Interactive Explainer · Bangla + English Subtitles</p>
          <h2 className="mt-0.5 text-lg font-bold text-navy">How SafeDevice BD Works</h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="btn-primary !px-3 !py-1.5 text-xs"
          >
            {playing ? "Pause Storyboard" : "Auto-Play Storyboard"}
          </button>
          <span className="rounded-full bg-navy-tint px-2.5 py-1 text-xs font-bold text-navy">
            Scene {scene.step} / {SCENES.length}
          </span>
        </div>
      </div>

      {/* Animated Visual Storyboard Stage */}
      <div className="mt-4 overflow-hidden rounded-xl bg-navy p-6 text-white">
        <div className="flex items-center justify-between text-xs text-white/70">
          <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-semibold text-white">{scene.tag}</span>
          <span>SafeDevice BD Capstone Explainer</span>
        </div>

        <h3 className="mt-4 text-xl font-bold leading-snug sm:text-2xl">{scene.bnTitle}</h3>
        <p className="mt-3 text-base leading-relaxed text-white/95">{scene.bnText}</p>

        {/* English Subtitle Bar */}
        <div className="mt-5 rounded-lg border border-white/15 bg-black/35 px-4 py-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-verified-tint">English Subtitle</p>
          <p className="mt-1 text-sm text-white/90">{scene.enSubtitle}</p>
        </div>

        {/* Progress bar & controls */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-1.5">
            {SCENES.map((s, i) => (
              <button
                key={s.step}
                type="button"
                aria-label={`Scene ${s.step}`}
                onClick={() => { setIdx(i); setPlaying(false); }}
                className={`h-2 rounded-full transition-all ${i === idx ? "w-7 bg-verified-tint" : "w-2 bg-white/30 hover:bg-white/60"}`}
              />
            ))}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => { setIdx((i) => (i - 1 + SCENES.length) % SCENES.length); setPlaying(false); }}
              className="rounded-md border border-white/25 px-3 py-1 text-xs font-semibold hover:bg-white/10"
            >
              ← Previous
            </button>
            <button
              type="button"
              onClick={() => { setIdx((i) => (i + 1) % SCENES.length); setPlaying(false); }}
              className="rounded-md bg-white px-3 py-1 text-xs font-semibold text-navy hover:bg-navy-tint"
            >
              Next →
            </button>
          </div>
        </div>
      </div>

      {/* Real Video Upload / Embed Option (Honest — never pretends a pre-rendered video exists) */}
      {!compact && (
        <div className="mt-5 rounded-lg border border-navy/10 bg-paper p-4">
          <h3 className="text-sm font-bold text-navy">Attach Your Recorded Explainer Video (MP4 or YouTube Embed)</h3>
          <p className="mt-1 text-xs text-ink/70">
            No fake video player is shown here. When you record your Bangla voiceover + English subtitle MP4 from the 11-scene storyboard above, preview it locally or embed your YouTube presentation link below.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-medium">
              Preview local MP4/WebM file
              <input
                type="file"
                accept="video/mp4,video/webm"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setActiveEmbed(null);
                    setVideoUrl(URL.createObjectURL(file));
                  }
                }}
                className="field mt-1 !py-1.5 text-xs"
              />
            </label>
            <div className="flex items-end gap-2">
              <label className="flex-1 text-xs font-medium">
                Or embed YouTube URL
                <input
                  value={embedUrl}
                  onChange={(e) => setEmbedUrl(e.target.value)}
                  placeholder="https://www.youtube.com/embed/..."
                  className="field mt-1 !py-1.5 text-xs"
                />
              </label>
              <button
                type="button"
                onClick={() => {
                  const raw = embedUrl.trim();
                  if (!raw) return;
                  const match = raw.match(/(?:v=|youtu\.be\/|embed\/)([A-Za-z0-9_-]{11})/);
                  const finalUrl = match ? `https://www.youtube.com/embed/${match[1]}` : raw;
                  setVideoUrl(null);
                  setActiveEmbed(finalUrl);
                }}
                className="btn-ghost !px-3 !py-1.5 text-xs"
              >
                Load
              </button>
            </div>
          </div>

          {videoUrl && (
            <video controls className="mt-4 w-full rounded-lg border border-navy/15 bg-black" src={videoUrl} />
          )}
          {activeEmbed && (
            <iframe
              src={activeEmbed}
              title="SafeDevice BD Explainer Video"
              className="mt-4 aspect-video w-full rounded-lg border border-navy/15"
              allowFullScreen
            />
          )}
        </div>
      )}
    </section>
  );
}
