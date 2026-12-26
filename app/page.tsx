import Screen from "./screen"
export const metadata={title:"電卓",manifest:"/calc.webmanifest",appleWebApp:{capable:true,title:"電卓",statusBarStyle:"black-translucent"},icons:{apple:"/calc.png",icon:"/calc.png"}}
export default function Page(){return <Screen id="calc"/>}
