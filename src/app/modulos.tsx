import { CalendarDays, Megaphone, Package, Settings2, UsersRound, UtensilsCrossed, Wallet, type LucideIcon } from 'lucide-react'
import { P } from '../auth/permisos'

export interface Modulo {
  ruta: string
  titulo: string
  /** Texto corto para la tarjeta de inicio */
  resumen: string
  icono: LucideIcon
  /** Basta con uno de ellos; vacío = todos los socios */
  permisos: string[]
  /** Aparece en la barra inferior */
  enBarra?: boolean
  administracion?: boolean
}

export const MODULOS: Modulo[] = [
  {
    ruta: '/reservas',
    titulo: 'Reservas',
    resumen: 'Reserva el día y consulta el calendario',
    icono: CalendarDays,
    permisos: [P.RESERVAS_LISTAR, P.RESERVAS_CREAR],
    enBarra: true,
  },
  {
    ruta: '/mesas',
    titulo: 'Mesas',
    resumen: 'Comidas y cenas con menú',
    icono: UtensilsCrossed,
    permisos: [P.MESAS_LISTAR, P.MESAS_RESERVAR],
    enBarra: true,
  },
  {
    ruta: '/tablon',
    titulo: 'Tablón',
    resumen: 'Avisos y noticias del local',
    icono: Megaphone,
    permisos: [P.NOTICIAS_LISTAR],
    enBarra: true,
  },
  {
    ruta: '/existencias',
    titulo: 'Existencias',
    resumen: 'Lo que gastas y repones del local',
    icono: Package,
    permisos: [P.INVENTARIO_USAR, P.INVENTARIO_GESTIONAR],
  },
  {
    ruta: '/pagos',
    titulo: 'Pagos',
    resumen: 'Tu saldo, cuotas y gastos',
    icono: Wallet,
    permisos: [],
  },
  {
    ruta: '/usuarios',
    titulo: 'Socios',
    resumen: 'Libro de socios, altas y bajas',
    icono: UsersRound,
    permisos: [P.ADMIN_USUARIOS],
    administracion: true,
  },
  {
    ruta: '/ajustes',
    titulo: 'Ajustes del local',
    resumen: 'Asociación, normas y perfiles',
    icono: Settings2,
    permisos: [P.ADMIN_PARAMETROS],
    administracion: true,
  },
]
