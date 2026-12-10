import { useState } from 'react'
import { BarChart3, BookOpen, LoaderCircle, TrendingUp } from 'lucide-react'
import { supabase } from '../supabaseClient'

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09a6.6 6.6 0 0 1 0-4.18V7.07H2.18a11 11 0 0 0 0 9.86l3.66-2.84Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53Z"
      />
    </svg>
  )
}

const FEATURES = [
  {
    icon: BookOpen,
    title: 'Registro por ejercicio',
    description: 'Guarda peso y repeticiones de cada serie. La próxima vez, Atlas carga tu último registro.',
  },
  {
    icon: BarChart3,
    title: 'Volumen y constancia',
    description: 'Consulta tonelaje, sesiones y racha por semana, mes o año.',
  },
  {
    icon: TrendingUp,
    title: 'Progreso medible',
    description: 'Compara tu fuerza entre periodos con los datos que ya registraste.',
  },
]

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function mensajeAutenticacion(error) {
  const mensaje = error?.message?.toLowerCase() ?? ''

  if (mensaje.includes('invalid login credentials')) return 'Correo o contraseña incorrectos.'
  if (mensaje.includes('email not confirmed')) return 'Debes confirmar tu correo antes de iniciar sesión.'
  if (mensaje.includes('already registered')) return 'Ya existe una cuenta con este correo.'
  if (mensaje.includes('weak password')) return 'La contraseña es demasiado débil. Usa al menos 6 caracteres.'
  if (mensaje.includes('too many requests')) return 'Demasiados intentos. Espera un momento y vuelve a intentarlo.'

  return 'No se pudo completar la operación. Inténtalo de nuevo.'
}

export default function AtlasLogin() {
  const [modo, setModo] = useState('login')
  const [formulario, setFormulario] = useState({ nombre: '', correo: '', contrasena: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  function cambiarModo(siguienteModo) {
    setModo(siguienteModo)
    setError('')
    setSuccess('')
  }

  function actualizarCampo(campo, valor) {
    setFormulario((anterior) => ({ ...anterior, [campo]: valor }))
  }

  async function handleGoogleSignIn() {
    setError('')
    setSuccess('')
    setLoading(true)

    try {
      const { error: signInError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
          queryParams: { prompt: 'select_account' },
        },
      })

      if (signInError) throw signInError
    } catch (signInError) {
      setError(mensajeAutenticacion(signInError))
      setLoading(false)
    }
  }

  async function handleCorreoSubmit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

    const nombre = formulario.nombre.trim()
    const correo = formulario.correo.trim()
    const contrasena = formulario.contrasena

    if (modo === 'register' && !nombre) {
      setError('Escribe tu nombre completo.')
      return
    }
    if (!correo) {
      setError('Escribe tu correo electrónico.')
      return
    }
    if (!EMAIL_PATTERN.test(correo)) {
      setError('El correo electrónico no tiene un formato válido.')
      return
    }
    if (!contrasena) {
      setError('Escribe tu contraseña.')
      return
    }
    if (modo === 'register' && contrasena.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.')
      return
    }

    setLoading(true)

    try {
      if (modo === 'register') {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: correo,
          password: contrasena,
          options: { data: { full_name: nombre } },
        })

        if (signUpError) throw signUpError
        if (!data.session) {
          setSuccess('Cuenta creada. Revisa tu correo para confirmarla y después inicia sesión.')
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: correo,
          password: contrasena,
        })

        if (signInError) throw signInError
      }
    } catch (authError) {
      setError(mensajeAutenticacion(authError))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-dvh bg-[#141312] text-[#e6e2dd]">
      <div className="mx-auto flex min-h-dvh max-w-6xl flex-col px-5 py-6 sm:px-8 lg:px-12">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/brand/atlas-logo.jpg"
              alt=""
              className="h-9 w-9 shrink-0 rounded-lg object-cover"
              draggable="false"
            />
            <span className="font-display text-[15px] font-semibold tracking-[0.12em] text-[#e6e2dd]">Atlas</span>
          </div>
          <span className="hidden text-[12px] text-[#7a7672] sm:block">Registro de entrenamiento</span>
        </header>

        <main className="grid flex-1 items-start gap-12 py-10 lg:grid-cols-[1fr_440px] lg:items-center lg:gap-16 lg:py-16">
          <section className="max-w-xl">
            <p className="text-[12px] font-medium tracking-[0.16em] text-[#8a8682] uppercase">
              Registro de fuerza
            </p>

            <h1 className="mt-5 font-display text-4xl font-semibold leading-[1.1] tracking-tight text-[#f5f3ef] sm:text-5xl">
              Tus series, con memoria.
            </h1>

            <p className="mt-5 max-w-lg text-[16px] leading-relaxed text-[#a8a4a0]">
              Anota peso y repeticiones en cada sesión. Atlas guarda tu historial para que sepas
              exactamente qué levantar la próxima vez.
            </p>

            <dl className="mt-10 space-y-6 border-t border-[#f5f3ef]/8 pt-8">
              {FEATURES.map((feature) => {
                const Icon = feature.icon
                return (
                  <div key={feature.title} className="flex gap-4">
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#f5f3ef]/8 bg-[#1d1b1a] text-[#b8d96a]">
                      <Icon className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden="true" />
                    </div>
                    <div>
                      <dt className="text-[14px] font-medium text-[#e6e2dd]">{feature.title}</dt>
                      <dd className="mt-1 text-[13px] leading-relaxed text-[#8a8682]">{feature.description}</dd>
                    </div>
                  </div>
                )
              })}
            </dl>
          </section>

          <section className="w-full">
            <div className="panel-strong rounded-2xl p-7 sm:p-8">
              <h2 className="font-display text-2xl font-semibold text-[#f5f3ef]">
                {modo === 'register' ? 'Crear cuenta' : 'Iniciar sesión'}
              </h2>
              <p className="mt-2 text-[14px] text-[#8a8682]">
                {modo === 'register'
                  ? 'Guarda tu historial de entrenamiento en tu cuenta.'
                  : 'Entra para ver tu historial y seguir registrando.'}
              </p>

              {error && (
                <div className="mt-6 rounded-lg border border-[#d97a6a]/25 bg-[#2a1d1b] px-4 py-3 text-[13px] text-[#e8b8ae]">
                  {error}
                </div>
              )}

              {success && (
                <div className="mt-6 rounded-lg border border-[#8fb86a]/25 bg-[#1f2a1b] px-4 py-3 text-[13px] text-[#cfe0b8]">
                  {success}
                </div>
              )}

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="mt-7 flex w-full items-center justify-center gap-3 rounded-lg border border-[#f5f3ef]/12 bg-[#f5f3ef] px-4 py-3 text-[14px] font-medium text-[#1a1918] transition-colors hover:bg-white disabled:opacity-50"
              >
                {loading ? <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" /> : <GoogleIcon />}
                {loading ? 'Conectando...' : 'Continuar con Google'}
              </button>

              <div className="my-6 flex items-center gap-3 text-[11px] tracking-[0.08em] text-[#6a6662] uppercase">
                <span className="h-px flex-1 bg-[#f5f3ef]/10" />
                o con correo
                <span className="h-px flex-1 bg-[#f5f3ef]/10" />
              </div>

              <div className="grid grid-cols-2 gap-1 rounded-lg border border-[#f5f3ef]/10 bg-[#141312] p-1">
                <button
                  type="button"
                  onClick={() => cambiarModo('login')}
                  className={`rounded-md px-3 py-2 text-[13px] font-medium transition-colors ${
                    modo === 'login' ? 'bg-[#2a2826] text-[#f5f3ef]' : 'text-[#7a7672] hover:text-[#d6d2cd]'
                  }`}
                >
                  Iniciar sesión
                </button>
                <button
                  type="button"
                  onClick={() => cambiarModo('register')}
                  className={`rounded-md px-3 py-2 text-[13px] font-medium transition-colors ${
                    modo === 'register' ? 'bg-[#2a2826] text-[#f5f3ef]' : 'text-[#7a7672] hover:text-[#d6d2cd]'
                  }`}
                >
                  Crear cuenta
                </button>
              </div>

              <form onSubmit={handleCorreoSubmit} className="mt-5 space-y-4">
                {modo === 'register' && (
                  <label className="block">
                    <span className="text-[12px] font-medium text-[#b8b4b0]">Nombre completo</span>
                    <input
                      type="text"
                      value={formulario.nombre}
                      onChange={(event) => actualizarCampo('nombre', event.target.value)}
                      placeholder="Tu nombre"
                      autoComplete="name"
                      className="mt-1.5 w-full rounded-lg border border-[#f5f3ef]/12 bg-[#141312] px-4 py-3 text-[14px] text-[#f5f3ef] outline-none transition-colors placeholder:text-[#6a6662] focus:border-[#b8d96a]/60"
                    />
                  </label>
                )}

                <label className="block">
                  <span className="text-[12px] font-medium text-[#b8b4b0]">Correo electrónico</span>
                  <input
                    type="email"
                    value={formulario.correo}
                    onChange={(event) => actualizarCampo('correo', event.target.value)}
                    placeholder="nombre@correo.com"
                    autoComplete="email"
                    className="mt-1.5 w-full rounded-lg border border-[#f5f3ef]/12 bg-[#141312] px-4 py-3 text-[14px] text-[#f5f3ef] outline-none transition-colors placeholder:text-[#6a6662] focus:border-[#b8d96a]/60"
                  />
                </label>

                <label className="block">
                  <span className="text-[12px] font-medium text-[#b8b4b0]">Contraseña</span>
                  <input
                    type="password"
                    value={formulario.contrasena}
                    onChange={(event) => actualizarCampo('contrasena', event.target.value)}
                    placeholder={modo === 'register' ? 'Mínimo 6 caracteres' : 'Tu contraseña'}
                    autoComplete={modo === 'register' ? 'new-password' : 'current-password'}
                    className="mt-1.5 w-full rounded-lg border border-[#f5f3ef]/12 bg-[#141312] px-4 py-3 text-[14px] text-[#f5f3ef] outline-none transition-colors placeholder:text-[#6a6662] focus:border-[#b8d96a]/60"
                  />
                </label>

                <button
                  type="submit"
                  disabled={loading}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-[#e6e2dd] px-5 py-3.5 text-[14px] font-semibold text-[#141312] transition-colors hover:bg-[#f5f3ef] disabled:opacity-60"
                >
                  {loading && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  {loading ? 'Procesando...' : modo === 'register' ? 'Crear cuenta' : 'Entrar'}
                </button>
              </form>

              <p className="mt-6 text-center text-[12px] leading-relaxed text-[#6a6662]">
                Tus datos se guardan en tu cuenta.
              </p>
            </div>
          </section>
        </main>

        <footer className="flex flex-col gap-2 border-t border-[#f5f3ef]/8 pt-5 text-[12px] text-[#6a6662] sm:flex-row sm:items-center sm:justify-between">
          <span>Atlas</span>
          <span>Registro de entrenamiento</span>
        </footer>
      </div>
    </div>
  )
}
