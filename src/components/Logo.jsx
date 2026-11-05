import { officialImages } from '../assets/officialImages'
export default function Logo() {
  return officialImages.logo
    ? <img className="logo-image" src={officialImages.logo} alt="SINUMO" />
    : <span className="wordmark">SINUMO</span>
}
