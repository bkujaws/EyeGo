import Link from "next/link";
import {
  Eye,
  Building2,
  UserCheck,
  CalendarPlus,
  MonitorPlay,
  Search,
  Video,
  ArrowRight,
  CheckCircle2,
  Globe,
  Clock,
  Handshake,
  TrendingUp,
  DollarSign,
  Heart,
  Stethoscope,
  Users,
  BarChart3,
} from "lucide-react";

function Navbar() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-lg border-b border-zinc-200/60">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center shadow-md shadow-teal-500/20">
            <Eye className="h-5 w-5 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight text-zinc-900">
            Eye <span className="text-teal-600">GO</span>
          </span>
        </Link>
        <div className="hidden md:flex items-center gap-8 text-sm font-medium text-zinc-600">
          <a href="#how-it-works" className="hover:text-teal-600 transition-colors">
            How It Works
          </a>
          <a href="#benefits" className="hover:text-teal-600 transition-colors">
            Benefits
          </a>
          <Link
            href="/login"
            className="hover:text-teal-600 transition-colors"
          >
            Log In
          </Link>
          <Link
            href="/signup/clinic"
            className="inline-flex items-center gap-1.5 bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700 transition-colors shadow-sm"
          >
            Get Started
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </nav>
  );
}

function HeroSection() {
  return (
    <section className="relative pt-32 pb-24 overflow-hidden">
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-teal-50 via-white to-emerald-50/60" />
      <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-gradient-to-bl from-teal-100/40 to-transparent rounded-full blur-3xl -translate-y-1/2 translate-x-1/4" />
      <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-gradient-to-tr from-emerald-100/30 to-transparent rounded-full blur-3xl translate-y-1/3 -translate-x-1/4" />

      <div className="relative max-w-7xl mx-auto px-6">
        <div className="max-w-3xl mx-auto text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 bg-teal-50 border border-teal-200 text-teal-700 text-sm font-medium px-4 py-1.5 rounded-full mb-8">
            <Stethoscope className="h-4 w-4" />
            The Future of Optometry is Remote
          </div>

          <h1 className="text-5xl md:text-6xl lg:text-7xl font-extrabold tracking-tight text-zinc-900 leading-[1.08]">
            Remote Eye Care,{" "}
            <span className="bg-gradient-to-r from-teal-600 to-emerald-600 bg-clip-text text-transparent">
              Made Simple
            </span>
          </h1>

          <p className="mt-6 text-lg md:text-xl text-zinc-600 max-w-2xl mx-auto leading-relaxed">
            The first marketplace connecting independent optometry clinics with
            remote ODs. Add telehealth to your practice in days, not months.
          </p>

          {/* CTAs */}
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/signup/clinic"
              className="group inline-flex items-center gap-2 bg-teal-600 text-white px-8 py-3.5 rounded-xl text-base font-semibold hover:bg-teal-700 transition-all shadow-lg shadow-teal-600/25 hover:shadow-xl hover:shadow-teal-600/30 hover:-translate-y-0.5"
            >
              <Building2 className="h-5 w-5" />
              I&apos;m a Clinic
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link
              href="/signup/od"
              className="group inline-flex items-center gap-2 bg-white text-zinc-900 border-2 border-zinc-200 px-8 py-3.5 rounded-xl text-base font-semibold hover:border-teal-300 hover:bg-teal-50 transition-all hover:-translate-y-0.5"
            >
              <UserCheck className="h-5 w-5" />
              I&apos;m an Optometrist
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>

          <p className="mt-6 text-sm text-zinc-500">
            Already have an account?{" "}
            <Link
              href="/login"
              className="text-teal-600 font-medium hover:text-teal-700 underline underline-offset-4"
            >
              Log in here
            </Link>
          </p>
        </div>

        {/* Abstract visual element */}
        <div className="mt-16 max-w-4xl mx-auto">
          <div className="relative bg-white rounded-2xl border border-zinc-200 shadow-2xl shadow-zinc-200/50 p-8 overflow-hidden">
            <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-bl from-teal-100/60 to-transparent rounded-bl-[80px]" />
            <div className="grid grid-cols-3 gap-6 relative">
              <div className="flex flex-col items-center gap-3 p-6 bg-gradient-to-b from-teal-50 to-white rounded-xl border border-teal-100">
                <div className="h-12 w-12 rounded-xl bg-teal-600 flex items-center justify-center">
                  <Building2 className="h-6 w-6 text-white" />
                </div>
                <span className="text-sm font-semibold text-zinc-900">Clinic Posts Shift</span>
                <span className="text-xs text-zinc-500 text-center">Set hours, requirements, and pay rate</span>
              </div>
              <div className="flex flex-col items-center gap-3 p-6 bg-gradient-to-b from-emerald-50 to-white rounded-xl border border-emerald-100">
                <div className="h-12 w-12 rounded-xl bg-emerald-600 flex items-center justify-center">
                  <UserCheck className="h-6 w-6 text-white" />
                </div>
                <span className="text-sm font-semibold text-zinc-900">OD Claims Shift</span>
                <span className="text-xs text-zinc-500 text-center">Browse available shifts nearby</span>
              </div>
              <div className="flex flex-col items-center gap-3 p-6 bg-gradient-to-b from-teal-50 to-white rounded-xl border border-teal-100">
                <div className="h-12 w-12 rounded-xl bg-teal-600 flex items-center justify-center">
                  <Video className="h-6 w-6 text-white" />
                </div>
                <span className="text-sm font-semibold text-zinc-900">See Patients</span>
                <span className="text-xs text-zinc-500 text-center">HIPAA-compliant video calls</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function HowItWorksSection() {
  return (
    <section id="how-it-works" className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-zinc-900 tracking-tight">
            How It Works
          </h2>
          <p className="mt-4 text-lg text-zinc-500 max-w-2xl mx-auto">
            Get started in minutes, not months. Our platform makes telehealth
            simple for both sides.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-12 max-w-5xl mx-auto">
          {/* For Clinics */}
          <div>
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-teal-600 mb-8 bg-teal-50 px-4 py-2 rounded-full border border-teal-200">
              <Building2 className="h-4 w-4" />
              For Clinics
            </div>
            <div className="space-y-8">
              {[
                {
                  step: "1",
                  icon: UserCheck,
                  title: "Sign Up & Set Up",
                  desc: "Create your clinic profile, add your practice details, and configure your telehealth preferences.",
                },
                {
                  step: "2",
                  icon: CalendarPlus,
                  title: "Post Shifts",
                  desc: "List available telehealth shifts with your requirements, schedule, and compensation.",
                },
                {
                  step: "3",
                  icon: MonitorPlay,
                  title: "Connect with ODs",
                  desc: "Review OD profiles, approve claims, and start seeing patients through secure video.",
                },
              ].map((item) => (
                <div key={item.step} className="flex gap-4">
                  <div className="flex-shrink-0 h-10 w-10 rounded-full bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center text-white font-bold text-sm shadow-md shadow-teal-500/20">
                    {item.step}
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-zinc-900 flex items-center gap-2">
                      <item.icon className="h-4 w-4 text-teal-600" />
                      {item.title}
                    </h3>
                    <p className="mt-1 text-sm text-zinc-500 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* For ODs */}
          <div>
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-600 mb-8 bg-emerald-50 px-4 py-2 rounded-full border border-emerald-200">
              <Stethoscope className="h-4 w-4" />
              For ODs
            </div>
            <div className="space-y-8">
              {[
                {
                  step: "1",
                  icon: UserCheck,
                  title: "Create Profile",
                  desc: "Showcase your credentials, specialties, availability, and preferred practice types.",
                },
                {
                  step: "2",
                  icon: Search,
                  title: "Browse Shifts",
                  desc: "Find telehealth shifts that match your schedule, skills, and compensation expectations.",
                },
                {
                  step: "3",
                  icon: Video,
                  title: "See Patients Remotely",
                  desc: "Connect with clinic patients through our HIPAA-compliant video platform from anywhere.",
                },
              ].map((item) => (
                <div key={item.step} className="flex gap-4">
                  <div className="flex-shrink-0 h-10 w-10 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white font-bold text-sm shadow-md shadow-emerald-500/20">
                    {item.step}
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-zinc-900 flex items-center gap-2">
                      <item.icon className="h-4 w-4 text-emerald-600" />
                      {item.title}
                    </h3>
                    <p className="mt-1 text-sm text-zinc-500 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function BenefitsSection() {
  const clinicBenefits = [
    {
      icon: TrendingUp,
      title: "Scale Your Practice",
      desc: "Add telehealth capacity without hiring full-time staff or expanding your physical space.",
    },
    {
      icon: DollarSign,
      title: "Reduce Overhead",
      desc: "Pay only for the shifts you need. No long-term commitments or benefits to manage.",
    },
    {
      icon: Heart,
      title: "Continuity of Care",
      desc: "Keep patients in your practice even when your in-house OD is unavailable.",
    },
  ];

  const odBenefits = [
    {
      icon: Globe,
      title: "Work From Anywhere",
      desc: "See patients from your home office, a co-working space, or anywhere with good internet.",
    },
    {
      icon: Clock,
      title: "Flexible Scheduling",
      desc: "Choose shifts that fit your lifestyle. Work as much or as little as you want.",
    },
    {
      icon: Handshake,
      title: "Build Clinic Relationships",
      desc: "Develop ongoing partnerships with clinics that value your expertise.",
    },
  ];

  return (
    <section id="benefits" className="py-24 bg-gradient-to-b from-zinc-50 to-white">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-zinc-900 tracking-tight">
            Built for Both Sides
          </h2>
          <p className="mt-4 text-lg text-zinc-500 max-w-2xl mx-auto">
            Whether you run a clinic or practice optometry, Eye GO works for you.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
          {/* Clinic Benefits */}
          <div className="bg-white rounded-2xl border border-zinc-200 p-8 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-teal-500 to-teal-600 flex items-center justify-center">
                <Building2 className="h-5 w-5 text-white" />
              </div>
              <h3 className="text-lg font-bold text-zinc-900">For Clinics</h3>
            </div>
            <div className="space-y-5">
              {clinicBenefits.map((b) => (
                <div key={b.title} className="flex gap-3">
                  <div className="flex-shrink-0 mt-0.5">
                    <CheckCircle2 className="h-5 w-5 text-teal-500" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-zinc-900">
                      {b.title}
                    </h4>
                    <p className="text-sm text-zinc-500 mt-0.5">{b.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* OD Benefits */}
          <div className="bg-white rounded-2xl border border-zinc-200 p-8 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center">
                <Stethoscope className="h-5 w-5 text-white" />
              </div>
              <h3 className="text-lg font-bold text-zinc-900">For ODs</h3>
            </div>
            <div className="space-y-5">
              {odBenefits.map((b) => (
                <div key={b.title} className="flex gap-3">
                  <div className="flex-shrink-0 mt-0.5">
                    <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-zinc-900">
                      {b.title}
                    </h4>
                    <p className="text-sm text-zinc-500 mt-0.5">{b.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function StatsSection() {
  const stats = [
    { value: "500+", label: "Clinics", icon: Building2 },
    { value: "1,200+", label: "ODs", icon: Users },
    { value: "10,000+", label: "Shifts Completed", icon: BarChart3 },
  ];

  return (
    <section className="py-20 bg-gradient-to-r from-teal-600 via-teal-600 to-emerald-600 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(255,255,255,0.08),transparent)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(255,255,255,0.05),transparent)]" />
      <div className="relative max-w-5xl mx-auto px-6">
        <div className="grid grid-cols-3 gap-8">
          {stats.map((s) => (
            <div key={s.label} className="text-center">
              <div className="flex justify-center mb-3">
                <div className="h-12 w-12 rounded-xl bg-white/15 flex items-center justify-center backdrop-blur-sm">
                  <s.icon className="h-6 w-6 text-white" />
                </div>
              </div>
              <div className="text-4xl md:text-5xl font-extrabold text-white tracking-tight">
                {s.value}
              </div>
              <div className="mt-1 text-sm font-medium text-teal-100">
                {s.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CTASection() {
  return (
    <section className="py-24 bg-white">
      <div className="max-w-3xl mx-auto px-6 text-center">
        <h2 className="text-3xl md:text-4xl font-bold text-zinc-900 tracking-tight">
          Ready to Transform Your Practice?
        </h2>
        <p className="mt-4 text-lg text-zinc-500 max-w-xl mx-auto">
          Join the growing network of clinics and optometrists using Eye GO
          to deliver remote eye care.
        </p>
        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            href="/signup/clinic"
            className="group inline-flex items-center gap-2 bg-teal-600 text-white px-8 py-3.5 rounded-xl text-base font-semibold hover:bg-teal-700 transition-all shadow-lg shadow-teal-600/25 hover:shadow-xl hover:shadow-teal-600/30 hover:-translate-y-0.5"
          >
            <Building2 className="h-5 w-5" />
            Get Started as a Clinic
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
          <Link
            href="/signup/od"
            className="group inline-flex items-center gap-2 bg-white text-zinc-900 border-2 border-zinc-200 px-8 py-3.5 rounded-xl text-base font-semibold hover:border-teal-300 hover:bg-teal-50 transition-all hover:-translate-y-0.5"
          >
            <UserCheck className="h-5 w-5" />
            Join as an OD
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-zinc-200 bg-zinc-50">
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="flex flex-col md:flex-row items-start justify-between gap-8">
          <div>
            <Link href="/" className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center">
                <Eye className="h-4 w-4 text-white" />
              </div>
              <span className="text-lg font-bold tracking-tight text-zinc-900">
                Eye <span className="text-teal-600">GO</span>
              </span>
            </Link>
            <p className="mt-3 text-sm text-zinc-500 max-w-xs">
              The remote optometry marketplace connecting clinics with
              licensed ODs for telehealth shifts.
            </p>
          </div>

          <div className="flex gap-16">
            <div>
              <h4 className="text-sm font-semibold text-zinc-900 mb-3">
                Platform
              </h4>
              <ul className="space-y-2 text-sm text-zinc-500">
                <li>
                  <Link href="/signup/clinic" className="hover:text-teal-600 transition-colors">
                    For Clinics
                  </Link>
                </li>
                <li>
                  <Link href="/signup/od" className="hover:text-teal-600 transition-colors">
                    For ODs
                  </Link>
                </li>
                <li>
                  <a href="#how-it-works" className="hover:text-teal-600 transition-colors">
                    How It Works
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-zinc-900 mb-3">
                Company
              </h4>
              <ul className="space-y-2 text-sm text-zinc-500">
                <li>
                  <a href="#" className="hover:text-teal-600 transition-colors">
                    About
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-teal-600 transition-colors">
                    Privacy
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-teal-600 transition-colors">
                    Terms
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-zinc-200 text-center text-xs text-zinc-400">
          &copy; {new Date().getFullYear()} Eye GO. All rights reserved. HIPAA-compliant telehealth platform.
        </div>
      </div>
    </footer>
  );
}

export default function LandingPage() {
  return (
    <div className="flex flex-col min-h-full">
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <HowItWorksSection />
        <BenefitsSection />
        <StatsSection />
        <CTASection />
      </main>
      <Footer />
    </div>
  );
}
