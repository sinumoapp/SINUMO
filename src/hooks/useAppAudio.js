import { useEffect } from 'react'
import { appAudio } from '../services/appAudio'

export default function useAppAudio(preferences) {
  useEffect(() => { if (preferences) appAudio.configure(preferences) }, [preferences])
}
