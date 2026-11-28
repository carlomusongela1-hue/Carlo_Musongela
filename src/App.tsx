import React, { Suspense, lazy, useMemo, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import {
  Code2,
  CheckCircle2,
  Smartphone,
  Database,
  Mail,
  Github,
  Linkedin,
  Send,
  Phone,
  ArrowUp,
  Loader2,
} from "lucide-react";
import { ProjectModal } from "./components/ProjectModal";
import { SuccessModal } from "./components/SuccessModal";
import { WhatsAppButton } from "./components/WhatsAppButton";
import { MouseFollower } from "./components/MouseFollower";
import ClientLogos from "./components/ClientLogos";
import { SmoothScroll, scrollToId } from "./components/motion/SmoothScroll";
import { ScrollProgress } from "./components/motion/ScrollProgress";
import { Reveal, RevealGroup, RevealItem } from "./components/motion/Reveal";
import { Magnetic } from "./components/motion/Magnetic";
import { Navbar } from "./sections/Navbar";
import { Hero } from "./sections/Hero";
import { About } from "./sections/About";
import { Experience } from "./sections/Experience";
import { Projects } from "./sections/Projects";
import { TechMarquee } from "./sections/TechMarquee";
import { SectionHeading } from "./sections/SectionHeading";
import { projectsData } from "./data/projects";
import { staticProfile } from "./data/profile";
import { CV_URL, photos } from "./data/resume";
import { localized, toEducationView, toJobView } from "./lib/content";
import { useI18n } from "./i18n/context";
import { usePortfolioData } from "./hooks/usePortfolioData";
import {
  getPublicProfile,
  getPublishedExperiences,
  getPublishedFormations,
  getPublishedProjects,
  getPublishedServiceCards,
  getPublishedSkills,
  publicAssetUrl,
} from "./services/portfolio";
import type {
  ExperienceRecord,
  FormationRecord,
  Project,
  ServiceCardData,
  SkillRecord,
} from "./types/portfolio";

const DEFAULT_PHONE = "+243803122782";
const DEFAULT_EMAIL = "Carlomusongela1@gmail.com";
const emptyExperiences: ExperienceRecord[] = [];
const emptyFormations: FormationRecord[] = [];
const emptySkills: SkillRecord[] = [];

/** Backend status notes are for the site owner: shown while developing, never to visitors. */
function DevNotice({ children }: { children: React.ReactNode }) {
  if (!import.meta.env.DEV) return null;
  return <p role="status" className="mb-6 text-center text-sm text-amber-300">[dev] {children}</p>;
}

const AdminPage = lazy(() => import("./pages/AdminPage").then((m) => ({ default: m.AdminPage })));

const emptyServiceFallback: ServiceCardData[] = [];

const serviceStyles = [
  { icon: Code2, accent: "from-purple-600 to-blue-600" },
  { icon: Database, accent: "from-teal-600 to-emerald-600" },
  { icon: Smartphone, accent: "from-blue-600 to-purple-600" },
];

const inputClass =
  "peer w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 pt-6 pb-2 text-white placeholder-transparent focus:outline-none focus:border-purple-400/60 focus:bg-white/[0.06] transition-colors";
const labelClass =
  "pointer-events-none absolute left-4 top-2 text-xs text-gray-400 transition-all peer-placeholder-shown:top-4 peer-placeholder-shown:text-base peer-focus:top-2 peer-focus:text-xs peer-focus:text-purple-300";

function PublicPortfolio() {
  const { t, lang } = useI18n();
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const projectState = usePortfolioData(getPublishedProjects, projectsData);
  const serviceState = usePortfolioData(getPublishedServiceCards, emptyServiceFallback);
  const profileState = usePortfolioData(getPublicProfile, staticProfile);
  const experienceState = usePortfolioData(getPublishedExperiences, emptyExperiences);
  const formationState = usePortfolioData(getPublishedFormations, emptyFormations);
  const skillState = usePortfolioData(getPublishedSkills, emptySkills);
  const profile = profileState.data ?? staticProfile;
  const serviceCards = serviceState.data;

  // Published Supabase rows replace the CV copy; with none published (or on error) the CV copy stays.
  const jobs = useMemo(
    () => (experienceState.source === "supabase" && experienceState.data.length ? experienceState.data.map((r) => toJobView(r, lang, t)) : undefined),
    [experienceState, lang, t],
  );
  const education = useMemo(
    () => (formationState.source === "supabase" && formationState.data.length ? formationState.data.map((r) => toEducationView(r, lang, t)) : undefined),
    [formationState, lang, t],
  );
  const skills = skillState.source === "supabase" && skillState.data.length ? skillState.data.map((s) => s.name) : undefined;

  const phone = profile.whatsapp_number || DEFAULT_PHONE;
  const email = profile.contact_email || DEFAULT_EMAIL;
  const cvUrl = publicAssetUrl(profile.cv_path) || CV_URL;
  const [formData, setFormData] = useState({ name: "", email: "", message: "" });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSending(true);
    setSendError(null);
    try {
      const response = await fetch("https://formspree.io/f/xwpbnrgk", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(formData),
      });
      if (response.ok) {
        setIsSuccessModalOpen(true);
        setFormData({ name: "", email: "", message: "" });
      } else {
        setSendError(t.contact.sendError);
      }
    } catch {
      setSendError(t.contact.networkError);
    } finally {
      setIsSending(false);
    }
  };

  const openProjectModal = (project: Project) => {
    setSelectedProject(project);
    setIsProjectModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white relative overflow-x-clip">
      <SmoothScroll />
      <ScrollProgress />
      <MouseFollower />

      {/* Ambient background */}
      <div aria-hidden className="fixed inset-0 pointer-events-none">
        <div className="absolute -top-40 -left-40 h-[36rem] w-[36rem] rounded-full bg-purple-700/20 blur-[120px] animate-float" />
        <div className="absolute top-1/3 -right-40 h-[32rem] w-[32rem] rounded-full bg-teal-600/15 blur-[120px] animate-float-delayed" />
        <div className="absolute bottom-0 left-1/3 h-[28rem] w-[28rem] rounded-full bg-blue-700/15 blur-[120px] animate-float-slow" />
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.4) 1px, transparent 1px)",
            backgroundSize: "64px 64px",
            maskImage: "radial-gradient(ellipse at center, black 30%, transparent 75%)",
            WebkitMaskImage: "radial-gradient(ellipse at center, black 30%, transparent 75%)",
          }}
        />
      </div>

      <Navbar cvUrl={cvUrl} />

      <main>
        <Hero profile={profile} fallback={staticProfile} />
        {profileState.error && (
          <div className="relative z-10 -mt-10">
            <DevNotice>{t.hero.profileError} ({profileState.error})</DevNotice>
          </div>
        )}

        <TechMarquee items={skills} />
        <About projectCount={projectState.data.length} />

        <div className="relative z-10 py-10">
          <ClientLogos />
        </div>

        {/* Services */}
        <section id="services" className="py-28 px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="max-w-7xl mx-auto">
            <SectionHeading
              eyebrow={t.services.eyebrow}
              title={
                <>
                  {t.services.titleStart} <span className="gradient-text">{t.services.titleHighlight}</span>
                </>
              }
              description={t.services.description}
            />

            {serviceState.error && <DevNotice>{t.services.error}</DevNotice>}
            {serviceState.isLoading && <p role="status" className="mb-6 text-center text-sm text-gray-400">{t.services.loading}</p>}

            {serviceState.source === "static" && (
              <RevealGroup className="grid md:grid-cols-3 gap-6" stagger={0.12}>
                {t.services.cards.map(({ title, text, items }, i) => {
                  const { icon: Icon, accent } = serviceStyles[i % serviceStyles.length];
                  return (
                  <RevealItem
                    key={i}
                    className="group relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] p-8 hover:border-purple-400/40 transition-colors"
                  >
                    <div className={`absolute -top-24 -right-24 h-48 w-48 rounded-full bg-gradient-to-br ${accent} opacity-0 blur-3xl transition-opacity duration-500 group-hover:opacity-30`} />
                    <div className={`mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${accent} shadow-lg transition-transform duration-500 group-hover:rotate-6 group-hover:scale-110`}>
                      <Icon className="h-6 w-6 text-white" />
                    </div>
                    <h3 className="font-display text-xl font-semibold mb-3">{title}</h3>
                    <p className="text-gray-400 mb-6">{text}</p>
                    <ul className="space-y-3 text-sm text-gray-300">
                      {items.map((item) => (
                        <li key={item} className="flex items-center gap-3">
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-300" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </RevealItem>
                  );
                })}
              </RevealGroup>
            )}
            {serviceState.source === "supabase" && serviceCards.length === 0 && (
              <p className="text-center text-gray-400">{t.services.empty}</p>
            )}
            {serviceState.source === "supabase" && serviceCards.length > 0 && (
              <RevealGroup className="grid md:grid-cols-3 gap-6">
                {serviceCards.map((service) => (
                  <RevealItem key={service.id} className="group rounded-3xl border border-white/10 bg-white/[0.03] p-8 hover:border-purple-400/40 transition-colors">
                    <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-600 to-teal-600 shadow-lg transition-transform duration-500 group-hover:rotate-6 group-hover:scale-110">
                      <CheckCircle2 className="h-6 w-6 text-white" />
                    </div>
                    <h3 className="font-display text-xl font-semibold mb-4">{localized(service, "title", lang)}</h3>
                    {localized(service, "description", lang) && <p className="text-gray-400">{localized(service, "description", lang)}</p>}
                    {service.cta_url && service.cta_label && (
                      <a href={service.cta_url} className="inline-block mt-6 text-purple-300 hover:text-white">{localized(service, "cta_label", lang)}</a>
                    )}
                  </RevealItem>
                ))}
              </RevealGroup>
            )}
          </div>
        </section>

        <Experience jobs={jobs} education={education} />
        <Projects state={projectState} onOpen={openProjectModal} />

        {/* Contact */}
        <section id="contact" className="py-28 px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="max-w-6xl mx-auto">
            <SectionHeading
              eyebrow={t.contact.eyebrow}
              title={
                <>
                  {t.contact.titleStart} <span className="gradient-text">{t.contact.titleHighlight}</span>
                </>
              }
              description={t.contact.description}
            />

            <div className="grid lg:grid-cols-[0.9fr_1.1fr] gap-6">
              <Reveal className="relative overflow-hidden rounded-3xl border border-white/10 min-h-[22rem]">
                <img
                  src={photos.work.src}
                  srcSet={photos.work.srcSet}
                  sizes="(min-width: 1024px) 40vw, 90vw"
                  alt={t.contact.photoAlt}
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-gray-950 via-gray-950/60 to-gray-950/10" />
                <div className="relative flex h-full flex-col justify-end p-8 gap-4">
                  <p className="font-display text-2xl font-semibold">{t.contact.tagline}</p>
                  <a href={`tel:${phone.replace(/\s/g, "")}`} className="flex items-center gap-3 text-gray-200 hover:text-white">
                    <Phone className="h-5 w-5 text-teal-300" /> {phone}
                  </a>
                  <a href={`mailto:${email}`} className="flex items-center gap-3 text-gray-200 hover:text-white break-all">
                    <Mail className="h-5 w-5 text-teal-300" /> {email}
                  </a>
                  <div className="flex gap-4 pt-2">
                    <a href={profile.github_url ?? "https://github.com/Mcleroi01"} target="_blank" rel="noopener noreferrer" aria-label="GitHub" className="rounded-full border border-white/15 p-2.5 hover:bg-white/10">
                      <Github className="h-5 w-5" />
                    </a>
                    <a href={profile.linkedin_url ?? "https://linkedin.com/in/carlo-musongela-bb024b202"} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className="rounded-full border border-white/15 p-2.5 hover:bg-white/10">
                      <Linkedin className="h-5 w-5" />
                    </a>
                  </div>
                </div>
              </Reveal>

              <Reveal delay={0.1} className="rounded-3xl border border-white/10 bg-white/[0.03] p-8 backdrop-blur-sm">
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid md:grid-cols-2 gap-5">
                    <div className="relative">
                      <input id="name" name="name" type="text" value={formData.name} onChange={handleInputChange} required placeholder={t.contact.namePlaceholder} className={inputClass} />
                      <label htmlFor="name" className={labelClass}>{t.contact.name}</label>
                    </div>
                    <div className="relative">
                      <input id="email" name="email" type="email" value={formData.email} onChange={handleInputChange} required placeholder="you@example.com" className={inputClass} />
                      <label htmlFor="email" className={labelClass}>{t.contact.email}</label>
                    </div>
                  </div>
                  <div className="relative">
                    <textarea id="message" name="message" value={formData.message} onChange={handleInputChange} required rows={7} placeholder={t.contact.message} className={`${inputClass} resize-none`} />
                    <label htmlFor="message" className={labelClass}>{t.contact.message}</label>
                  </div>
                  {sendError && <p role="alert" className="text-sm text-red-300">{sendError}</p>}
                  <button
                    type="submit"
                    disabled={isSending}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-teal-600 px-8 py-4 font-semibold shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40 transition-shadow disabled:opacity-60"
                  >
                    {isSending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
                    {isSending ? t.contact.sending : t.contact.send}
                  </button>
                </form>
              </Reveal>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-white/5 py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6 pb-16 md:pb-0 md:pr-20">
          <div className="text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-2 mb-2">
              <Code2 className="h-6 w-6 text-purple-400" />
              <span className="font-display text-lg font-bold gradient-text">I'mcleroi01</span>
            </div>
            <p className="text-sm text-gray-400">Carlo Musongela · {t.footer.basedIn} {profile.location ?? staticProfile.location}</p>
            <p className="text-xs text-gray-500 mt-1">© {new Date().getFullYear()} I'mcleroi01. {t.footer.rights}</p>
          </div>
          <p className="text-sm text-gray-500">{t.footer.builtWith}</p>
          <Magnetic>
            <button
              onClick={() => scrollToId("home")}
              aria-label={t.nav.backToTop}
              className="rounded-full border border-white/15 p-3 text-gray-300 hover:text-white hover:bg-white/10"
            >
              <ArrowUp className="h-5 w-5" />
            </button>
          </Magnetic>
        </div>
      </footer>

      <ProjectModal isOpen={isProjectModalOpen} onClose={() => setIsProjectModalOpen(false)} project={selectedProject} />
      <SuccessModal
        isOpen={isSuccessModalOpen}
        onClose={() => setIsSuccessModalOpen(false)}
        title={t.contact.successTitle}
        message={t.contact.successMessage}
        closeLabel={t.projects.modal.close}
      />
      <WhatsAppButton phoneNumber={phone.replace(/[^\d+]/g, "")} />
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<PublicPortfolio />} />
        <Route
          path="/admin"
          element={
            <Suspense fallback={<div className="min-h-screen bg-gray-950" />}>
              <AdminPage />
            </Suspense>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
