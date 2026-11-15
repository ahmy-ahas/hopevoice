import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Eye, Volume2, Siren, LayoutDashboard, ArrowRight, CheckCircle2 } from 'lucide-react'
import Wordmark from '../components/common/Wordmark'
import LangSwitch from '../components/common/LangSwitch'
import HeroArt from '../components/landing/HeroArt'

export default function Landing() {
  const { t } = useTranslation()

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col font-sans selection:bg-amber selection:text-navy-dark">
      {/* Skip to main content */}
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-50 bg-paper border-2 border-ink p-3 rounded-dev font-bold shadow-dev">
        {t('common.skip')}
      </a>

      {/* Header */}
      <header className="sticky top-0 z-40 bg-paper/95 backdrop-blur-sm border-b-2 border-ink px-4 sm:px-8 py-3.5">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <Link to="/" className="inline-flex items-center">
            <Wordmark className="text-2xl sm:text-3xl" />
          </Link>

          <nav aria-label={t('nav.main')} className="flex flex-wrap items-center gap-4 sm:gap-8 text-sm font-bold">
            <a href="#features" className="text-ink hover:text-navy transition-colors">{t('landing.nav.features')}</a>
            <a href="#how" className="text-ink hover:text-navy transition-colors">{t('landing.nav.how')}</a>
            <a href="#contact" className="text-ink hover:text-navy transition-colors">{t('landing.nav.contact')}</a>
          </nav>

          <div className="flex items-center gap-3 ms-auto sm:ms-0">
            <LangSwitch />
            <Link
              to="/login"
              className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-dev border-2 border-navy bg-navy text-paper font-bold shadow-dev hover:bg-navy-dark active:translate-y-0.5 transition-all text-sm"
            >
              {t('landing.hero.login')}
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="main" className="flex-1">
        {/* Hero Section */}
        <section className="px-4 sm:px-8 py-12 lg:py-20 max-w-6xl mx-auto border-b-2 border-line">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-6 text-start">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-dev bg-navy-tint border border-navy-line text-xs font-bold text-navy uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-forest" aria-hidden="true" />
                Assistive Eye-Control Platform
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-ink leading-[1.15]">
                {t('landing.hero.h1Part1')}
                <span className="text-navy relative inline-block underline decoration-amber decoration-4 underline-offset-4">
                  {t('landing.hero.h1Accent')}
                </span>
                {t('landing.hero.h1Part2')}
              </h1>

              <p className="text-lg sm:text-xl text-ink/85 leading-relaxed max-w-xl font-medium">
                {t('landing.hero.sub')}
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-4">
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center gap-2 min-h-[52px] px-7 rounded-dev border-2 border-navy bg-navy text-paper text-lg font-bold shadow-dev hover:bg-navy-dark active:translate-y-0.5 transition-all"
                >
                  {t('landing.hero.login')}
                  <ArrowRight className="h-5 w-5 rtl:-scale-x-100" aria-hidden="true" />
                </Link>

                <Link
                  to="/register"
                  className="inline-flex items-center justify-center min-h-[52px] px-7 rounded-dev border-2 border-ink bg-paper text-ink text-lg font-bold shadow-dev hover:bg-navy-tint active:translate-y-0.5 transition-all"
                >
                  {t('landing.hero.register')}
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 w-full flex justify-center">
              <HeroArt />
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="px-4 sm:px-8 py-16 lg:py-24 max-w-6xl mx-auto border-b-2 border-line">
          <div className="mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-navy bg-navy-tint px-2.5 py-1 rounded-dev border border-navy-line inline-block mb-3">
              {t('landing.features.title')}
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-navy">
              {t('landing.features.tagline')}
            </h2>
          </div>

          {/* Asymmetric Ruled Layout */}
          <div className="grid md:grid-cols-12 gap-6 items-stretch">
            {/* Lead Feature (Left / Large) */}
            <div className="md:col-span-6 lg:col-span-7 bg-paper-deep rounded-dev border-2 border-ink p-8 shadow-dev flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="w-14 h-14 rounded-dev border-2 border-ink bg-white flex items-center justify-center text-navy shadow-dev-sm">
                    <Eye className="h-7 w-7" aria-hidden="true" />
                  </div>
                  <span className="font-display text-4xl font-extrabold text-navy/40">01</span>
                </div>
                <h3 className="text-2xl font-extrabold text-navy mb-3">
                  {t('landing.features.f1Title')}
                </h3>
                <p className="text-base sm:text-lg text-ink/80 leading-relaxed font-medium">
                  {t('landing.features.f1Desc')}
                </p>
              </div>

              <div className="mt-8 pt-6 border-t border-line flex items-center gap-3 text-sm font-semibold text-navy">
                <CheckCircle2 className="h-5 w-5 text-forest" aria-hidden="true" />
                <span>Zero proprietary eye-tracking hardware required</span>
              </div>
            </div>

            {/* Stacked 3 Features (Right) */}
            <div className="md:col-span-6 lg:col-span-5 flex flex-col gap-4">
              {/* Feature 2 */}
              <div className="bg-white rounded-dev border-2 border-ink p-6 shadow-dev-sm">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <Volume2 className="h-5 w-5 text-navy" aria-hidden="true" />
                    <h3 className="text-lg font-bold text-navy">{t('landing.features.f2Title')}</h3>
                  </div>
                  <span className="font-display text-xl font-bold text-navy/40">02</span>
                </div>
                <p className="text-sm text-ink/80 leading-relaxed">
                  {t('landing.features.f2Desc')}
                </p>
              </div>

              {/* Feature 3 */}
              <div className="bg-white rounded-dev border-2 border-ink p-6 shadow-dev-sm border-s-4 border-s-alert">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <Siren className="h-5 w-5 text-alert" aria-hidden="true" />
                    <h3 className="text-lg font-bold text-alert">{t('landing.features.f3Title')}</h3>
                  </div>
                  <span className="font-display text-xl font-bold text-alert/40">03</span>
                </div>
                <p className="text-sm text-ink/80 leading-relaxed">
                  {t('landing.features.f3Desc')}
                </p>
              </div>

              {/* Feature 4 */}
              <div className="bg-white rounded-dev border-2 border-ink p-6 shadow-dev-sm">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <LayoutDashboard className="h-5 w-5 text-navy" aria-hidden="true" />
                    <h3 className="text-lg font-bold text-navy">{t('landing.features.f4Title')}</h3>
                  </div>
                  <span className="font-display text-xl font-bold text-navy/40">04</span>
                </div>
                <p className="text-sm text-ink/80 leading-relaxed">
                  {t('landing.features.f4Desc')}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section id="how" className="px-4 sm:px-8 py-16 lg:py-24 max-w-6xl mx-auto">
          <div className="text-start mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-navy bg-navy-tint px-2.5 py-1 rounded-dev border border-navy-line inline-block mb-3">
              {t('landing.how.title')}
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-navy">
              Calibrated in 3 simple steps
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {/* Step 1 */}
            <div className="bg-white rounded-dev border-2 border-ink p-6 shadow-dev space-y-4">
              <div className="flex items-center justify-between">
                <span className="w-10 h-10 rounded-dev bg-navy text-paper flex items-center justify-center font-bold text-lg">1</span>
                <span className="text-xs font-bold uppercase tracking-wider text-navy-line">Setup</span>
              </div>
              <h3 className="text-xl font-bold text-ink">{t('landing.how.step1Title')}</h3>
              <p className="text-sm text-ink/80 leading-relaxed">{t('landing.how.step1Desc')}</p>
            </div>

            {/* Step 2 */}
            <div className="bg-white rounded-dev border-2 border-ink p-6 shadow-dev space-y-4">
              <div className="flex items-center justify-between">
                <span className="w-10 h-10 rounded-dev bg-navy text-paper flex items-center justify-center font-bold text-lg">2</span>
                <span className="text-xs font-bold uppercase tracking-wider text-navy-line">Calibration</span>
              </div>
              <h3 className="text-xl font-bold text-ink">{t('landing.how.step2Title')}</h3>
              <p className="text-sm text-ink/80 leading-relaxed">{t('landing.how.step2Desc')}</p>
            </div>

            {/* Step 3 */}
            <div className="bg-white rounded-dev border-2 border-ink p-6 shadow-dev space-y-4 border-t-4 border-t-amber">
              <div className="flex items-center justify-between">
                <span className="w-10 h-10 rounded-dev bg-amber text-navy-dark flex items-center justify-center font-bold text-lg">3</span>
                <span className="text-xs font-bold uppercase tracking-wider text-amber-text">Action</span>
              </div>
              <h3 className="text-xl font-bold text-ink">{t('landing.how.step3Title')}</h3>
              <p className="text-sm text-ink/80 leading-relaxed">{t('landing.how.step3Desc')}</p>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer id="contact" className="bg-navy-dark text-paper border-t-4 border-ink py-12 px-4 sm:px-8 mt-auto">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center md:text-start">
            <Wordmark className="text-2xl !text-paper" />
            <p className="text-sm text-navy-line max-w-md">
              {t('landing.footer.copyright')}
            </p>
          </div>
          <div className="text-xs sm:text-sm text-navy-line text-center md:text-end space-y-1">
            <p className="font-semibold text-paper/90">{t('landing.footer.builtWith')}</p>
            <p className="opacity-70">Final Year Project · Department of Computer Science</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
