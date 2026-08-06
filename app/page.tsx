"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { guardarUbicacionUsuario } from "@/lib/rutas-actions"
import Image from "next/image";
import Link from "next/link";
import {
  Calendar,
  Clock3,
  MapPin,
  ArrowRight,
} from "lucide-react";

const MIN_SAVE_INTERVAL_MS = 15000
const MIN_DISTANCE_TO_SAVE_METERS = 15

type PositionSnapshot = {
  lat: number
  lng: number
  accuracy: number
  updatedAt: number
}

function toRadians(value: number) {
  return (value * Math.PI) / 180
}

function getDistanceMeters(
  from: Pick<PositionSnapshot, "lat" | "lng">,
  to: Pick<PositionSnapshot, "lat" | "lng">
) {
  const earthRadiusMeters = 6371000

  const deltaLat = toRadians(to.lat - from.lat)
  const deltaLng = toRadians(to.lng - from.lng)

  const lat1 = toRadians(from.lat)
  const lat2 = toRadians(to.lat)

  const haversine =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) *
      Math.cos(lat2) *
      Math.sin(deltaLng / 2) ** 2

  const arc = 2 * Math.atan2(
    Math.sqrt(haversine),
    Math.sqrt(1 - haversine)
  )

  return earthRadiusMeters * arc
}

function formatGeolocationError(error: GeolocationPositionError) {
  switch (error.code) {
    case error.PERMISSION_DENIED:
      return "Debes permitir el acceso a ubicación para activar el seguimiento."

    case error.POSITION_UNAVAILABLE:
      return "La posición no está disponible en este momento."

    case error.TIMEOUT:
      return "Se agotó el tiempo al obtener tu ubicación."

    default:
      return "No se pudo iniciar el seguimiento de ubicación."
  }
}

export default function SeguimientoPage() {
  const [isWatching, setIsWatching] = useState(false)
  const [position, setPosition] = useState<PositionSnapshot | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null)

  const watchIdRef = useRef<number | null>(null)
  const lastSavedRef = useRef<PositionSnapshot | null>(null)
  const savingRef = useRef(false)

  const stopWatch = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current)
      watchIdRef.current = null
    }

    setIsWatching(false)
  }, [])

  const maybeSavePosition = useCallback(
    async (snapshot: PositionSnapshot) => {
      if (savingRef.current) return

      const previous = lastSavedRef.current

      const elapsed = previous
        ? snapshot.updatedAt - previous.updatedAt
        : Infinity

      const moved = previous
        ? getDistanceMeters(previous, snapshot)
        : Infinity

      const shouldSave =
        !previous ||
        elapsed >= MIN_SAVE_INTERVAL_MS ||
        moved >= MIN_DISTANCE_TO_SAVE_METERS

      if (!shouldSave) return

      try {
        savingRef.current = true

        await guardarUbicacionUsuario({
          userLat: snapshot.lat,
          userLng: snapshot.lng,
        })

        lastSavedRef.current = snapshot
        setLastSavedAt(snapshot.updatedAt)

      } catch (saveError) {
        setError(
          saveError instanceof Error
            ? saveError.message
            : "No se pudo guardar ubicación"
        )
      } finally {
        savingRef.current = false
      }
    },
    []
  )

  const startWatch = useCallback(() => {
    if (!navigator.geolocation) {
      setError("Tu navegador no soporta geolocalización")
      return
    }

    if (watchIdRef.current !== null) {
      return
    }

    setError(null)

    watchIdRef.current = navigator.geolocation.watchPosition(
      (geoPosition) => {
        const snapshot: PositionSnapshot = {
          lat: geoPosition.coords.latitude,
          lng: geoPosition.coords.longitude,
          accuracy: geoPosition.coords.accuracy,
          updatedAt: Date.now(),
        }

        setPosition(snapshot)
        setIsWatching(true)

        void maybeSavePosition(snapshot)
      },
      (geoError) => {
        setIsWatching(false)
        setError(formatGeolocationError(geoError))
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      }
    )
  }, [maybeSavePosition])

  useEffect(() => {
    startWatch()

    return () => {
      stopWatch()
    }
  }, [startWatch, stopWatch])

  const mapUrl = position
    ? `https://maps.google.com/maps?q=${position.lat},${position.lng}&z=16&output=embed`
    : null

  return (
  <main className="min-h-screen bg-neutral-950 text-white">
    {/* Hero */}
    <section className="mx-auto flex max-w-6xl flex-col items-center gap-12 px-6 py-20 lg:flex-row">
      <div className="flex-1">
        <p className="mb-4 text-sm uppercase tracking-[0.3em] text-orange-500">
          Iglesia Cristiana Monte Sion
        </p>

        <h1 className="text-5xl font-black leading-tight lg:text-7xl">
          Un domingo para
          <span className="block text-orange-500">
            encontrarnos con Dios.
          </span>
        </h1>

        <p className="max-w-lg text-lg text-neutral-400">
          Acompáñanos en una mañana de adoración, palabra y comunión.
          Nos dará mucho gusto recibirte.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="https://www.google.com/maps/place/Iglesia+Cristiana+Monte+Sion+-+Santa+Mar%C3%ADa+Atzompa,+Oaxaca/@17.0776601,-96.7640898,18z/data=!4m16!1m9!4m8!1m0!1m6!1m2!1s0x85c719fbd77eb0a3:0x180a16d55bf14f4!2sIglesia+Cristiana+Monte+Sion+-+Santa+Mar%C3%ADa+Atzompa,+Oaxaca,+Iglesia+Cristiana+Monte+Sion,+Cuicatl%C3%A1n+184,+Colonia+Ni%C3%B1os+H%C3%A9roes+Santa+Mar%C3%ADa+Atzompa,+71222+Oaxaca+de+Ju%C3%A1rez,+Oax.!2m2!1d-96.7621633!2d17.0776603!3m5!1s0x85c719fbd77eb0a3:0x180a16d55bf14f4!8m2!3d17.0776603!4d-96.7621633!16s%2Fg%2F11lf4prppx?entry=ttu&g_ep=EgoyMDI2MDgwNC4wIKXMDSoASAFQAw%3D%3D"
            className="rounded-xl bg-orange-500 px-6 py-3 font-semibold hover:bg-orange-600"
          >
            Cómo llegar
          </Link>

          <Link
            href="https://www.instagram.com/montesionoaxaca/p/DbrLrF0pVK7/"
            className="rounded-xl border border-white/10 px-6 py-3 hover:bg-white/5"
          >
            Ver invitación
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 pt-6 sm:grid-cols-3">
          <div className="rounded-xl border border-white/10 p-4">
            <Calendar className="mb-2 text-orange-500" />
            <p className="text-sm text-neutral-400">Fecha</p>
            <strong>9 Agosto</strong>
          </div>

          <div className="rounded-xl border border-white/10 p-4">
            <Clock3 className="mb-2 text-orange-500" />
            <p className="text-sm text-neutral-400">Hora</p>
            <strong>10:30 A.M.</strong>
          </div>

          <div className="rounded-xl border border-white/10 p-4">
            <MapPin className="mb-2 text-orange-500" />
            <p className="text-sm text-neutral-400">Lugar</p>
            <strong>Monte Sion</strong>
          </div>
        </div>
      </div>

      <div className="flex-1">
        <Image
          src="/logo.png"
          alt="Culto Unido"
          width={500}
          height={900}
          className="mx-auto rounded-3xl shadow-2xl"
        />
      </div>
    </section>

    {/* CTA */}
    <section className="mx-auto max-w-6xl px-6 pb-20">
      <div className="rounded-3xl bg-orange-500 p-10 text-neutral-950">
        <h2 className="text-3xl font-bold">
          ¡Te esperamos este domingo!
        </h2>

        <p className="mt-3 max-w-xl">
          Comparte esta invitación con tu familia y amigos.
          Todos son bienvenidos.
        </p>

        <Link
          href="https://www.google.com/maps/place/Iglesia+Cristiana+Monte+Sion+-+Santa+Mar%C3%ADa+Atzompa,+Oaxaca/@17.0776601,-96.7640898,18z/data=!4m16!1m9!4m8!1m0!1m6!1m2!1s0x85c719fbd77eb0a3:0x180a16d55bf14f4!2sIglesia+Cristiana+Monte+Sion+-+Santa+Mar%C3%ADa+Atzompa,+Oaxaca,+Iglesia+Cristiana+Monte+Sion,+Cuicatl%C3%A1n+184,+Colonia+Ni%C3%B1os+H%C3%A9roes+Santa+Mar%C3%ADa+Atzompa,+71222+Oaxaca+de+Ju%C3%A1rez,+Oax.!2m2!1d-96.7621633!2d17.0776603!3m5!1s0x85c719fbd77eb0a3:0x180a16d55bf14f4!8m2!3d17.0776603!4d-96.7621633!16s%2Fg%2F11lf4prppx?entry=ttu&g_ep=EgoyMDI2MDgwNC4wIKXMDSoASAFQAw%3D%3D"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-black px-6 py-3 text-white"
        >
          Abrir ubicación
          <ArrowRight size={18} />
        </Link>
      </div>
    </section>
  </main>
);

}