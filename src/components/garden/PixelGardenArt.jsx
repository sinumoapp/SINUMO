import { memo, useId } from 'react'

function PixelTree({x,y,small=false,warm=false}) {
  return <g transform={`translate(${x} ${y}) scale(${small?.6:1})`}>
    <path d="M-6 0h13v-9h-3v-22h7v-4h7v-5h-5v2h-11v-18h-9v22h-8v-5h-5v10h13v20h-4Z" fill="#635575"/>
    <path d="M-2-4h5v-28h-3v-21h-4v30h2Z" fill="#b9949b"/>
    <g className="pixel-tree-crown pixel-ambient">
    <path d="M-28-38v-8h-7v-17h7v-12h10v-8h12v-6h14v5h13v9h10v12h6v16h-7v10H16v5H-9v-3Z" fill="#426e70"/>
    <path d="M-28-49v-14h8v-12h13v-7H8v6h13v9h9v16H20v10H2v-4h-15v4h-10v-8Z" fill={warm?'#a7c58a':'#79af8c'}/>
    <path d="M-22-64h9v-9H0v-5h9v10h-9v8h-13v10h-9Zm25 10h11v-7h9v11h-8v5H3Z" fill={warm?'#d3e4a4':'#bbdc9f'}/>
    <path d="M-30-52h7v7h-7m23 4h8v6h-8m26-25h6v7h-6" fill="#568f79"/>
    <g fill="#f0d29a"><rect x="-12" y="-67" width="3" height="3"/><rect x="17" y="-52" width="3" height="3"/></g>
    </g>
  </g>
}
function Cloud({x,y}) {return <g transform={`translate(${x} ${y})`}><g className="pixel-cloud-drift pixel-ambient"><path d="M0 12h8V6h12V0h17v4h12v5h13v7h-8v4H7v-3H0Z" fill="#fff8e8"/><path d="M8 17h46v-5H40V8H25v4H8Z" fill="#d6e8df"/><path d="M20 5h16v4H20Z" fill="#fffdf0"/></g></g>}
export const PixelLandscape=memo(function PixelLandscape({section}) {
  const id=useId().replaceAll(':','')
  return <svg className="pixel-landscape" viewBox="0 0 320 176" shapeRendering="crispEdges" aria-hidden="true">
    <defs><pattern id={`${id}-soil`} width="30" height="20" patternUnits="userSpaceOnUse"><rect width="30" height="20" fill="#bd8e9b"/><path d="M2 3h6v3H2m15 7h4v3h-4m7-11h5v3h-5" fill="#dfb1ad"/><path d="M9 13h5v3H9m15 2h4v2h-4" fill="#a17691"/></pattern></defs>
    <Cloud x={25+(section%2)*25} y={12}/><Cloud x={215} y={31}/>
    <g className="pixel-far-plane">
    <path d="M0 116v-9h10V96h10V84h9V70h10v14h7v12h11v10h9v10h13v-9h9V94h10V79h9V65h9v14h8v13h10v14h10v10h23V99h12V85h10V70h10V57h9v16h9v15h10v14h12v14h22v-14h10V91h10V77h9v14h10v11h10v14h18V101h11V90h9v13h9v13Z" fill="#b4d2cc"/>
    <path d="M0 123v-9h22v-7h18v8h22v-5h29v7h27v-8h22v7h26v-9h30v8h21v-6h30v7h31v-9h20v7h22v-5h20v17Z" fill="#95bbac"/>
    </g>
    <g transform={`translate(${section%2?210:205} 69)`}><g className="pixel-island-float pixel-ambient"><path d="M0 0h66v10h-5v7h-8v6H14v-6H6v-7H0Z" fill="#796183"/><path d="M0 0h66v8H0Z" fill="#cb9ba6"/><path d="M-2-4h70v5H-2m7 5h6v5H5m19-5h5v3h-5m24-3h7v5h-7" fill="#8fbc7d"/><path d="M0-5h65v3H0Z" fill="#d3e4a4"/><path d="M19 16h27v4H19Z" fill="#ac7d95"/><path d="M14-6v-5h4v-3h8v4h4v4Z" fill="#a7a1b5"/></g></g>
    <PixelTree x={44} y={128} warm={section%2===1}/>{section%2===0&&<PixelTree x={303} y={128} small warm={section%3===0}/>}
    <path d="M0 128H150v6h90v-6h80v72H0Z" fill={`url(#${id}-soil)`}/>
    <path transform="translate(0 -12)" d="M0 161h12v4h23v-3h21v6h16v-4h19v5h27v-5h18v8h18v-4h28v5h21v-6h22v4h16v-7h25v3h26v-6h28v39H0Z" fill="#946f8b"/>
    <path transform="translate(0 -16)" d="M0 182h20v4h37v-5h23v7h30v-4h39v6h27v-4h20v3h35v-6h31v4h24v-5h34v18H0Z" fill="#6d597b"/>
    <path d="M0 128H150v6h90v-6h80v7h-7v5h-5v-6h-12v8h-5v-6h-12v4h-5v-6h-12v5h-5v-5h-12v6h-8v1h-8v6h-5v-6h-12v6h-6v-6h-13v4h-6v-4h-14v7h-6v-7h-13v-4h-11v-9h-13v5h-6v-5h-14v7h-5v-7h-13v4h-6v-4H93v6h-5v-6H76v4h-6v-4H54v7h-6v-7H33v5h-6v-5H12v4H6v-4H0Z" fill="#6a9c76"/>
    <path d="M0 126H152v6h86v-6h82v4h-78v6h-94v-6H0Z" fill="#c5e29c"/>
    <path d="M0 130h148v4h-9v-2h-17v3h-7v-3H96v3h-7v-3H70v3h-7v-3H40v3h-6v-3H12v3H0Zm151 6h87v4h-15v-2h-19v4h-8v-4h-21v3h-8v-3h-16Zm90-6h79v3h-13v4h-6v-4h-20v3h-6v-4h-20v4h-6v-4h-8Z" fill="#9bc880"/>
    <g fill="#827d9b"><path d="M18 126v-4h4v-4h8v4h5v4Zm254 0v-5h4v-3h7v3h5v5Z"/></g><path d="M24 120h5v3h-5m253 1h5v2h-5" fill="#d6cfdd"/>
    <g fill="#5b9372"><path d="M66 126v-6h3v3h3v-6h2v9m178 0v-7h3v4h3v-8h2v11"/></g>
    <g><path d="M134 128v-5h2v-4h2v9Z" fill="#b8a48a"/><path d="M131 123v-5h3v-3h5v3h3v5Z" fill="#d1a9c5"/><path d="M135 118h3v2h-3Z" fill="#f3e8d0"/></g>
    {Array.from({length:10},(_,i)=><rect key={i} x={(i*37+section*11)%314} y={147+(i*13)%46} width={3+(i%3)} height={2} fill={i%2?'#dfb5b0':'#a17f99'}/>)}
  </svg>
})
const flowerColors=[['#aa79ce','#ead2fa'],['#d87fa5','#ffd5e5'],['#4baea9','#b9f0e5'],['#d8af54','#ffebad']]
export const PixelFlower=memo(function PixelFlower({stage,variant=0}) {
  const [petal,light]=flowerColors[variant%4]
  const top=[39,30,23,15,10][stage]
  return <svg className="pixel-flower-art" viewBox="0 0 32 44" shapeRendering="crispEdges" aria-hidden="true">
    
    {stage===0?<><path d="M12 41v-4h2v-2h5v2h2v4Z" fill="#bb915d" stroke="#765e56" strokeWidth="1"/><path d="M15 38v-5h2v-3h3v5h-3v3Z" fill="#80b975" stroke="#395c59" strokeWidth="1" paintOrder="stroke fill"/><path d="M17 32v-3h4v4h-2v2h-2Z" fill={petal} stroke="#51465e" strokeWidth="1" paintOrder="stroke fill"/><path d="M18 30h2v2h-2Z" fill={light}/><path d="M14 37h3v2h-3Z" fill="#f4d7a2"/></>:<>
      <path d={`M15 42V${top}h3v${34-top}h-1v8Z`} fill="#3e716b"/>
      <path d="M15 37H9v-2H6v-4h6v2h4Zm2-7h5v-2h4v-4h-6v2h-3Z" fill="#74ad78" stroke="#3e716b" strokeWidth="1" paintOrder="stroke fill"/><path d="M8 32h4v2h-4m13-6h3v-2h-3" fill="#c6df9b"/>
      {stage===1?<><path d="M15 31h-4v-3H8v-6h4v3h3Zm3 0v-7h3v-3h5v6h-3v4Z" fill="#90c477" stroke="#3e716b" strokeWidth="1" paintOrder="stroke fill"/><path d="M14 28v-5h2v-3h4v3h2v5Z" fill={petal} stroke="#51465e" strokeWidth="1" paintOrder="stroke fill"/><path d="M16 22h3v3h-3Z" fill={light}/></>:stage===2?<><path d="M11 24v-4H8v-5h6v3h4v-3h6v5h-3v4Z" fill="#90c477" stroke="#3e716b" strokeWidth="1" paintOrder="stroke fill"/><path d="M13 18v-4h2v-3h4v3h2v4Z" fill={petal} stroke="#51465e" strokeWidth="1" paintOrder="stroke fill"/><rect x="15" y="12" width="3" height="3" fill={light}/></>:<g transform={stage===3?'translate(3 7) scale(.8)':undefined}>
        <path d="M12 20H7v-3H4v-6h4V7h4V3h8v4h4v4h4v6h-4v3h-5v3h-7Z" fill={petal} stroke="#51405f" strokeWidth="1" paintOrder="stroke fill"/>
        <path d="M13 4h6v5h-6m-8 8v-5h6v5m11-5h5v5h-5m-9 6h6v4h-6" fill={light}/>
        <path d="M12 10h8v2h2v6h-2v2h-8v-2h-2v-6h2Z" fill="#f0c367"/><path d="M13 11h5v3h-5Z" fill="#fff0b8"/>
      </g>}
    </>}
  </svg>
})
export function PixelWateringCan(){return <svg viewBox="0 0 26 24" shapeRendering="crispEdges" aria-hidden="true"><path d="M6 8V4h8v4h-2V6H8v2Zm-2 2H1v8h4v-2H3v-4h2Z" fill="#486c82"/><path d="M5 9h12v12H5Z" fill="#68aaa9"/><path d="M7 10h8v3H7Z" fill="#b5dbbf"/><path d="M17 11h3V8h3V5h3v5h-3v4h-6Z" fill="#7a97ab"/><path d="M6 21h11v2H6Z" fill="#486c82"/></svg>}
