"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { BrandMark } from "@/components/AppShell";
import { RollingCounter } from "@/components/RollingCounter";
import {
  calculateStudyPlan,
  computeDaysToExam,
  CurrentLevelOption,
  getLocalDateIso,
  WeakestSkillOption,
} from "@/lib/study-metrics";
import { useStudy } from "@/lib/study-store";

const TOTAL_QUESTIONS = 7;

const BAND_OPTIONS = [6.5, 7.0, 7.5, 8.0, 8.5];
const LEVEL_OPTIONS: CurrentLevelOption[] = [
  "Band 5.0 or below",
  "Band 5.5",
  "Band 6.0",
  "Band 6.5",
  "Band 7.0+",
];
const SKILL_OPTIONS: WeakestSkillOption[] = [
  "Vocabulary",
  "Reading",
  "Writing",
  "Speaking",
];
const DAY_OPTIONS = [2, 3, 4, 5, 6, 7];
const MINUTE_OPTIONS = [20, 30, 45, 60, 90, 120];

function addDaysIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return getLocalDateIso(d);
}

export default function OnboardingPage() {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const { hydrated, authResolved, authUser, config, updateConfig } = useStudy();

  const [step, setStep] = useState(0); // 0..6 = 7 questions, 7 = plan summary
  const [dir, setDir] = useState<1 | -1>(1);
  const [nameInput, setNameInput] = useState(config.name);
  const userEditedNameRef = useRef(false);

  // Sync name once local/cloud profile hydrates
  useEffect(() => {
    if (!userEditedNameRef.current && config.name && !nameInput) {
      setNameInput(config.name);
    }
  }, [config.name, nameInput]);

  // If the user is already onboarded (e.g. cloud sync just resolved for an authorized user), go straight to Today
  useEffect(() => {
    if (hydrated && authResolved && config.onboardingCompleted) {
      router.replace("/dashboard");
    }
  }, [hydrated, authResolved, config.onboardingCompleted, router]);

  const tapMotion = prefersReducedMotion ? undefined : { scale: 0.97 };

  const daysToExam = useMemo(
    () => computeDaysToExam(config.examDate),
    [config.examDate]
  );

  const plan = useMemo(
    () => calculateStudyPlan(config.examDate, config.daysPerWeek, config.minutesPerDay, 30),
    [config.examDate, config.daysPerWeek, config.minutesPerDay]
  );

  const goTo = (nextStep: number) => {
    setDir(nextStep >= step ? 1 : -1);
    setStep(nextStep);
  };

  const handleNext = () => {
    if (step === 0) {
      updateConfig({ name: nameInput.trim() });
    }
    if (step < TOTAL_QUESTIONS) {
      goTo(step + 1);
    }
  };

  const handleFinish = () => {
    updateConfig({
      name: nameInput.trim(),
      onboardingCompleted: true,
    });
    router.push("/dashboard");
  };

  return (
    <div
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      className="min-h-[100dvh] bg-[var(--bg-main)] text-[var(--ink-primary)] flex flex-col"
    >
      {/* Minimal Header */}
      <header
        style={{ paddingTop: "env(safe-area-inset-top)" }}
        className="border-b border-[var(--border-subtle)] px-5 sm:px-8"
      >
        <div className="mx-auto max-w-[65ch] min-h-[64px] flex items-center justify-between gap-4">
          <Link
            href={authUser || config.onboardingCompleted ? "/dashboard" : "/"}
            onClick={() => {
              if (authUser && !config.onboardingCompleted) {
                updateConfig({ name: nameInput.trim() || config.name, onboardingCompleted: true });
              }
            }}
            className="min-h-[44px] inline-flex items-center"
          >
            <BrandMark />
          </Link>
          <div className="flex items-center gap-3">
            {authUser && (
              <button
                type="button"
                onClick={handleFinish}
                className="min-h-[44px] px-3 rounded-full text-[14px] font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
              >
                Go to Today
              </button>
            )}
            <span className="text-[15px] text-[var(--ink-muted)] tabular-nums-ios">
              {step < TOTAL_QUESTIONS ? (
                <>
                  Question <RollingCounter value={`${step + 1}`} className="font-semibold text-[var(--ink-primary)]" /> of {TOTAL_QUESTIONS}
                </>
              ) : (
                "Your plan"
              )}
            </span>
          </div>
        </div>
      </header>

      {/* Progress Hairline */}
      <div className="h-1 bg-[var(--bg-surface)]">
        <div
          className="h-full bg-[var(--accent-primary)] transition-all duration-300"
          style={{ width: `${Math.min(100, ((step + 1) / (TOTAL_QUESTIONS + 1)) * 100)}%` }}
        />
      </div>

      {/* Centered Single-Question Stage */}
      <div className="flex-1 flex items-center justify-center px-5 sm:px-6 py-12">
        <div className="w-full max-w-[65ch]">
          <AnimatePresence mode="wait" initial={false}>
            {/* Q1: NAME */}
            {step === 0 && (
              <motion.section
                key="q1"
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: dir * 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: dir * -20 }}
                transition={{ duration: 0.2 }}
                className="grid gap-8"
              >
                <div className="grid gap-2.5">
                  <h1 className="text-[34px] sm:text-[40px] font-semibold tracking-[-0.03em] leading-[1.12]">
                    What should we call you?
                  </h1>
                  <p className="text-[18px] leading-[1.7] text-[var(--ink-muted)]">
                    No sign-in needed. Your answers stay locally in this browser and can be edited anytime in Profile.
                  </p>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleNext();
                  }}
                  className="grid gap-6"
                >
                  <input
                    autoFocus
                    type="text"
                    value={nameInput}
                    onChange={(e) => {
                      userEditedNameRef.current = true;
                      setNameInput(e.target.value);
                    }}
                    placeholder="Your first name"
                    aria-label="Your name"
                    className="min-h-[54px] px-5 rounded-2xl bg-white border border-[var(--border-subtle)] text-[20px] text-[var(--ink-primary)] outline-none focus:border-[var(--accent-primary)]"
                  />

                  <div className="flex items-center justify-end">
                    <motion.button
                      type="submit"
                      whileTap={tapMotion}
                      className="min-h-[50px] px-7 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[16px] font-semibold inline-flex items-center gap-2 hover:opacity-92 cursor-pointer transition-opacity"
                    >
                      <span>Continue</span>
                      <ArrowRight className="w-4 h-4" />
                    </motion.button>
                  </div>
                </form>
              </motion.section>
            )}

            {/* Q2: GOAL BAND */}
            {step === 1 && (
              <motion.section
                key="q2"
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: dir * 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: dir * -20 }}
                transition={{ duration: 0.2 }}
                className="grid gap-8"
              >
                <div className="grid gap-2.5">
                  <h1 className="text-[34px] sm:text-[40px] font-semibold tracking-[-0.03em] leading-[1.12]">
                    What is your goal IELTS band?
                  </h1>
                  <p className="text-[18px] leading-[1.7] text-[var(--ink-muted)]">
                    Choose the overall band score you are aiming for.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {BAND_OPTIONS.map((band) => {
                    const selected = config.targetBand === band;
                    return (
                      <motion.button
                        key={band}
                        type="button"
                        whileTap={tapMotion}
                        onClick={() => updateConfig({ targetBand: band })}
                        className={`min-h-[60px] rounded-2xl border text-[20px] font-semibold tabular-nums-ios cursor-pointer transition-colors ${
                          selected
                            ? "bg-[var(--accent-primary)] border-[var(--accent-primary)] text-[var(--ink-on-accent)]"
                            : "bg-white border-[var(--border-subtle)] text-[var(--ink-primary)] hover:border-[var(--accent-primary)]"
                        }`}
                      >
                        {band.toFixed(1)}
                      </motion.button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => goTo(0)}
                    className="min-h-[46px] px-4 rounded-full text-[16px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" /> Back
                  </button>
                  <motion.button
                    type="button"
                    whileTap={tapMotion}
                    onClick={handleNext}
                    className="min-h-[50px] px-7 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[16px] font-semibold inline-flex items-center gap-2 hover:opacity-92 cursor-pointer transition-opacity"
                  >
                    <span>Continue</span>
                    <ArrowRight className="w-4 h-4" />
                  </motion.button>
                </div>
              </motion.section>
            )}

            {/* Q3: EXAM DATE */}
            {step === 2 && (
              <motion.section
                key="q3"
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: dir * 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: dir * -20 }}
                transition={{ duration: 0.2 }}
                className="grid gap-8"
              >
                <div className="grid gap-2.5">
                  <h1 className="text-[34px] sm:text-[40px] font-semibold tracking-[-0.03em] leading-[1.12]">
                    When is your exam?
                  </h1>
                  <p className="text-[18px] leading-[1.7] text-[var(--ink-muted)]">
                    We will check honestly how many of the 30 units fit before this date.
                  </p>
                </div>

                <div className="grid gap-4">
                  <input
                    type="date"
                    value={config.examDate}
                    onChange={(e) => updateConfig({ examDate: e.target.value })}
                    aria-label="Exam date"
                    className="min-h-[54px] px-5 rounded-2xl bg-white border border-[var(--border-subtle)] text-[19px] tabular-nums-ios text-[var(--ink-primary)] outline-none focus:border-[var(--accent-primary)]"
                  />

                  <div className="flex flex-wrap gap-2">
                    {[
                      { label: "In 1 month", days: 30 },
                      { label: "In 3 months", days: 90 },
                      { label: "In 6 months", days: 180 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => updateConfig({ examDate: addDaysIso(preset.days) })}
                        className="min-h-[44px] px-4 rounded-full bg-[var(--bg-surface)] text-[15px] font-medium text-[var(--ink-primary)] hover:bg-[#e4ded3] cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  <p className="text-[16px] text-[var(--ink-muted)] tabular-nums-ios">
                    {daysToExam} days from today
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => goTo(1)}
                    className="min-h-[46px] px-4 rounded-full text-[16px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" /> Back
                  </button>
                  <motion.button
                    type="button"
                    whileTap={tapMotion}
                    onClick={handleNext}
                    className="min-h-[50px] px-7 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[16px] font-semibold inline-flex items-center gap-2 hover:opacity-92 cursor-pointer transition-opacity"
                  >
                    <span>Continue</span>
                    <ArrowRight className="w-4 h-4" />
                  </motion.button>
                </div>
              </motion.section>
            )}

            {/* Q4: CURRENT LEVEL */}
            {step === 3 && (
              <motion.section
                key="q4"
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: dir * 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: dir * -20 }}
                transition={{ duration: 0.2 }}
                className="grid gap-8"
              >
                <div className="grid gap-2.5">
                  <h1 className="text-[34px] sm:text-[40px] font-semibold tracking-[-0.03em] leading-[1.12]">
                    What is your current level?
                  </h1>
                  <p className="text-[18px] leading-[1.7] text-[var(--ink-muted)]">
                    A rough estimate is completely fine.
                  </p>
                </div>

                <div className="grid gap-2.5">
                  {LEVEL_OPTIONS.map((level) => {
                    const selected = config.currentLevel === level;
                    return (
                      <motion.button
                        key={level}
                        type="button"
                        whileTap={tapMotion}
                        onClick={() => updateConfig({ currentLevel: level })}
                        className={`min-h-[54px] px-5 rounded-2xl border text-left text-[18px] font-medium cursor-pointer transition-colors ${
                          selected
                            ? "bg-[var(--accent-primary)] border-[var(--accent-primary)] text-[var(--ink-on-accent)]"
                            : "bg-white border-[var(--border-subtle)] text-[var(--ink-primary)] hover:border-[var(--accent-primary)]"
                        }`}
                      >
                        {level}
                      </motion.button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => goTo(2)}
                    className="min-h-[46px] px-4 rounded-full text-[16px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" /> Back
                  </button>
                  <motion.button
                    type="button"
                    whileTap={tapMotion}
                    onClick={handleNext}
                    className="min-h-[50px] px-7 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[16px] font-semibold inline-flex items-center gap-2 hover:opacity-92 cursor-pointer transition-opacity"
                  >
                    <span>Continue</span>
                    <ArrowRight className="w-4 h-4" />
                  </motion.button>
                </div>
              </motion.section>
            )}

            {/* Q5: WEAKEST SKILL */}
            {step === 4 && (
              <motion.section
                key="q5"
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: dir * 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: dir * -20 }}
                transition={{ duration: 0.2 }}
                className="grid gap-8"
              >
                <div className="grid gap-2.5">
                  <h1 className="text-[34px] sm:text-[40px] font-semibold tracking-[-0.03em] leading-[1.12]">
                    Which skill feels weakest?
                  </h1>
                  <p className="text-[18px] leading-[1.7] text-[var(--ink-muted)]">
                    We will highlight this skill in your daily focus.
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  {SKILL_OPTIONS.map((skill) => {
                    const selected = config.weakestSkill === skill;
                    return (
                      <motion.button
                        key={skill}
                        type="button"
                        whileTap={tapMotion}
                        onClick={() => updateConfig({ weakestSkill: skill })}
                        className={`min-h-[60px] px-5 rounded-2xl border text-left text-[18px] font-medium cursor-pointer transition-colors ${
                          selected
                            ? "bg-[var(--accent-primary)] border-[var(--accent-primary)] text-[var(--ink-on-accent)]"
                            : "bg-white border-[var(--border-subtle)] text-[var(--ink-primary)] hover:border-[var(--accent-primary)]"
                        }`}
                      >
                        {skill}
                      </motion.button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => goTo(3)}
                    className="min-h-[46px] px-4 rounded-full text-[16px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" /> Back
                  </button>
                  <motion.button
                    type="button"
                    whileTap={tapMotion}
                    onClick={handleNext}
                    className="min-h-[50px] px-7 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[16px] font-semibold inline-flex items-center gap-2 hover:opacity-92 cursor-pointer transition-opacity"
                  >
                    <span>Continue</span>
                    <ArrowRight className="w-4 h-4" />
                  </motion.button>
                </div>
              </motion.section>
            )}

            {/* Q6: STUDY DAYS PER WEEK */}
            {step === 5 && (
              <motion.section
                key="q6"
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: dir * 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: dir * -20 }}
                transition={{ duration: 0.2 }}
                className="grid gap-8"
              >
                <div className="grid gap-2.5">
                  <h1 className="text-[34px] sm:text-[40px] font-semibold tracking-[-0.03em] leading-[1.12]">
                    How many days a week can you study?
                  </h1>
                  <p className="text-[18px] leading-[1.7] text-[var(--ink-muted)]">
                    Pick a schedule you can realistically keep every week.
                  </p>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                  {DAY_OPTIONS.map((days) => {
                    const selected = config.daysPerWeek === days;
                    return (
                      <motion.button
                        key={days}
                        type="button"
                        whileTap={tapMotion}
                        onClick={() => updateConfig({ daysPerWeek: days })}
                        className={`min-h-[60px] rounded-2xl border text-[18px] font-semibold tabular-nums-ios cursor-pointer transition-colors ${
                          selected
                            ? "bg-[var(--accent-primary)] border-[var(--accent-primary)] text-[var(--ink-on-accent)]"
                            : "bg-white border-[var(--border-subtle)] text-[var(--ink-primary)] hover:border-[var(--accent-primary)]"
                        }`}
                      >
                        {days}d
                      </motion.button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => goTo(4)}
                    className="min-h-[46px] px-4 rounded-full text-[16px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" /> Back
                  </button>
                  <motion.button
                    type="button"
                    whileTap={tapMotion}
                    onClick={handleNext}
                    className="min-h-[50px] px-7 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[16px] font-semibold inline-flex items-center gap-2 hover:opacity-92 cursor-pointer transition-opacity"
                  >
                    <span>Continue</span>
                    <ArrowRight className="w-4 h-4" />
                  </motion.button>
                </div>
              </motion.section>
            )}

            {/* Q7: MINUTES PER DAY */}
            {step === 6 && (
              <motion.section
                key="q7"
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: dir * 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: dir * -20 }}
                transition={{ duration: 0.2 }}
                className="grid gap-8"
              >
                <div className="grid gap-2.5">
                  <h1 className="text-[34px] sm:text-[40px] font-semibold tracking-[-0.03em] leading-[1.12]">
                    How many minutes per study day?
                  </h1>
                  <p className="text-[18px] leading-[1.7] text-[var(--ink-muted)]">
                    Your daily tasks in Today and Session will add up to this exact time.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {MINUTE_OPTIONS.map((mins) => {
                    const selected = config.minutesPerDay === mins;
                    return (
                      <motion.button
                        key={mins}
                        type="button"
                        whileTap={tapMotion}
                        onClick={() => updateConfig({ minutesPerDay: mins })}
                        className={`min-h-[60px] rounded-2xl border text-[18px] font-semibold tabular-nums-ios cursor-pointer transition-colors ${
                          selected
                            ? "bg-[var(--accent-primary)] border-[var(--accent-primary)] text-[var(--ink-on-accent)]"
                            : "bg-white border-[var(--border-subtle)] text-[var(--ink-primary)] hover:border-[var(--accent-primary)]"
                        }`}
                      >
                        {mins} min
                      </motion.button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => goTo(5)}
                    className="min-h-[46px] px-4 rounded-full text-[16px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" /> Back
                  </button>
                  <motion.button
                    type="button"
                    whileTap={tapMotion}
                    onClick={handleNext}
                    className="min-h-[50px] px-7 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[16px] font-semibold inline-flex items-center gap-2 hover:opacity-92 cursor-pointer transition-opacity"
                  >
                    <span>See my plan</span>
                    <ArrowRight className="w-4 h-4" />
                  </motion.button>
                </div>
              </motion.section>
            )}

            {/* FINAL SCREEN: HONEST PLAN SUMMARY */}
            {step === TOTAL_QUESTIONS && (
              <motion.section
                key="summary"
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: dir * 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: dir * -20 }}
                transition={{ duration: 0.2 }}
                className="grid gap-8"
              >
                <header className="grid gap-2.5">
                  <p className="text-[16px] font-medium text-[var(--accent-primary)]">
                    {nameInput.trim() ? `${nameInput.trim()}'s plan` : "Your study plan"}
                  </p>
                  <h1 className="text-[34px] sm:text-[40px] font-semibold tracking-[-0.03em] leading-[1.12]">
                    {plan.all30Fit
                      ? "All 30 units fit before your exam"
                      : `About ${plan.unitsThatFit} of 30 units fit before your exam`}
                  </h1>
                  <p className="text-[18px] leading-[1.7] text-[var(--ink-muted)]">
                    {plan.honestSummary}
                  </p>
                </header>

                {plan.warningMessage && (
                  <div
                    role="status"
                    className="pl-4 border-l-2 border-[#8a4f0e] py-1 text-[17px] leading-[1.7] text-[var(--ink-primary)]"
                  >
                    {plan.warningMessage}
                  </div>
                )}

                <dl className="divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)] text-[17px]">
                  {[
                    ["Goal band", `Band ${config.targetBand.toFixed(1)} (from ${config.currentLevel})`],
                    ["Exam date", `${config.examDate} (${daysToExam} days away)`],
                    ["Focus skill", config.weakestSkill],
                    ["Weekly routine", `${config.daysPerWeek} days × ${config.minutesPerDay} min/day`],
                    ["Pace", `${plan.unitsPerWeekExact} units per week`],
                  ].map(([label, val]) => (
                    <div key={label} className="py-3.5 flex items-baseline justify-between gap-4">
                      <dt className="text-[var(--ink-muted)]">{label}</dt>
                      <dd className="font-medium text-[var(--ink-primary)] text-right tabular-nums-ios">
                        {val}
                      </dd>
                    </div>
                  ))}
                </dl>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => goTo(6)}
                    className="min-h-[46px] px-4 rounded-full text-[16px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" /> Adjust time
                  </button>
                  <motion.button
                    type="button"
                    whileTap={tapMotion}
                    onClick={handleFinish}
                    className="min-h-[52px] px-8 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[17px] font-semibold inline-flex items-center gap-2 hover:opacity-92 cursor-pointer transition-opacity"
                  >
                    <span>Start my plan</span>
                    <ArrowRight className="w-4 h-4" />
                  </motion.button>
                </div>
              </motion.section>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
