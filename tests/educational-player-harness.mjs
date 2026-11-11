import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import EducationalVideoPlayer from '../src/components/education/EducationalVideoPlayer.jsx'
// Used only by the isolated browser test, never imported by the application.
export function mountFixture(host, props) {
 const root=createRoot(host)
 root.render(createElement(EducationalVideoPlayer,props))
 return {render:patch=>root.render(createElement(EducationalVideoPlayer,{...props,...patch})),unmount:()=>root.unmount()}
}
