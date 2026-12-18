import{i as e}from"./preload-helper-D2yxXLVK.js";import{t}from"./jsx-runtime-Dwpk6tgA.js";import{n,t as r}from"./Typography-uvHTT8D_.js";import{R as i,z as a}from"./iframe-CbzAOv2Z.js";import{n as o,t as s}from"./Stack-CedAN9w3.js";import{i as c,n as l,o as u,r as d,s as f,t as p}from"./KuraItemIcon-BKaXFuH4.js";var m,h,g,_,v,y,b,x;e((()=>{m=t(),i(),s(),r(),f(),l(),c(),h={title:`Atoms/Icons/KuraItemIcon`,component:p,args:{name:`supermarket`}},g={name:`有图标（超市）`},_={name:`不在清单里的 key 显示默认图标`,args:{name:`unknown-icon`}},v=[`dining`,`supermarket`,`train`,`home`,`medicine`,`income`,`cash`,`bank`,`credit-card`,`convenience-store`,`parcel`],y={name:`跟随字号`,render:()=>(0,m.jsx)(o,{spacing:1.5,sx:{p:2},children:[`1rem`,`1.5rem`,`2rem`].map(e=>(0,m.jsx)(n,{sx:{fontSize:e},children:v.map(e=>(0,m.jsx)(p,{name:e},e))},e))})},b={name:`全部 KuraNote 物件图标`,render:()=>(0,m.jsx)(a,{sx:{display:`grid`,gap:1.5,gridTemplateColumns:`repeat(auto-fill, minmax(72px, 1fr))`,p:2},children:u.map(e=>(0,m.jsxs)(o,{spacing:.5,sx:{alignItems:`center`},children:[(0,m.jsx)(a,{alt:``,component:`img`,src:d(e),sx:{height:40,width:40}}),(0,m.jsx)(n,{sx:{fontSize:10,textAlign:`center`},children:e})]},e))})},g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  name: "有图标（超市）"
}`,...g.parameters?.docs?.source}}},_.parameters={..._.parameters,docs:{..._.parameters?.docs,source:{originalSource:`{
  name: "不在清单里的 key 显示默认图标",
  args: {
    name: "unknown-icon"
  }
}`,..._.parameters?.docs?.source}}},y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
  name: "跟随字号",
  render: () => <Stack spacing={1.5} sx={{
    p: 2
  }}>
      {["1rem", "1.5rem", "2rem"].map(fontSize => <Typography key={fontSize} sx={{
      fontSize
    }}>
          {sampleIcons.map(name => <KuraItemIcon key={name} name={name} />)}
        </Typography>)}
    </Stack>
}`,...y.parameters?.docs?.source}}},b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{
  name: "全部 KuraNote 物件图标",
  render: () => <Box sx={{
    display: "grid",
    gap: 1.5,
    gridTemplateColumns: "repeat(auto-fill, minmax(72px, 1fr))",
    p: 2
  }}>
      {KURA_ITEM_ICON_NAMES.map(name => <Stack key={name} spacing={0.5} sx={{
      alignItems: "center"
    }}>
          <Box alt="" component="img" src={getKuraItemIconSrc(name)} sx={{
        height: 40,
        width: 40
      }} />
          <Typography sx={{
        fontSize: 10,
        textAlign: "center"
      }}>
            {name}
          </Typography>
        </Stack>)}
    </Box>
}`,...b.parameters?.docs?.source}}},x=[`Default`,`UnknownName`,`FontSizes`,`AllItemIcons`]}))();export{b as AllItemIcons,g as Default,y as FontSizes,_ as UnknownName,x as __namedExportsOrder,h as default};