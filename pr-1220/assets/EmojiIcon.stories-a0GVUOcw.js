import{i as e}from"./preload-helper-D2yxXLVK.js";import{t}from"./jsx-runtime-Dwpk6tgA.js";import{n,t as r}from"./Typography-uvHTT8D_.js";import{R as i,z as a}from"./iframe-CVOVVPMJ.js";import{n as o,t as s}from"./Stack-CedAN9w3.js";import{a as c,i as l,n as u,r as d,t as f}from"./EmojiIcon-DkOzPHwY.js";var p,m,h,g,_,v,y,b;e((()=>{p=t(),i(),s(),r(),u(),c(),m={title:`Atoms/Icons/EmojiIcon`,component:f,args:{emoji:`🛒`}},h={name:`有图标（超市）`},g={name:`没有图标时显示 emoji`,args:{emoji:`🦄`}},_=[`🍽️`,`🛒`,`🚃`,`🏠`,`💊`,`💰`,`💴`,`🏦`,`💳`,`🏪`,`📦`],v={name:`跟随字号`,render:()=>(0,p.jsx)(o,{spacing:1.5,sx:{p:2},children:[`1rem`,`1.5rem`,`2rem`].map(e=>(0,p.jsx)(n,{sx:{fontSize:e},children:_.map(e=>(0,p.jsx)(f,{emoji:e},e))},e))})},y={name:`全部 KuraNote 物件图标`,render:()=>(0,p.jsx)(a,{sx:{display:`grid`,gap:1.5,gridTemplateColumns:`repeat(auto-fill, minmax(72px, 1fr))`,p:2},children:d.map(e=>(0,p.jsxs)(o,{spacing:.5,sx:{alignItems:`center`},children:[(0,p.jsx)(a,{alt:``,component:`img`,src:l(e),sx:{height:40,width:40}}),(0,p.jsx)(n,{sx:{fontSize:10,textAlign:`center`},children:e})]},e))})},h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  name: "有图标（超市）"
}`,...h.parameters?.docs?.source}}},g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  name: "没有图标时显示 emoji",
  args: {
    emoji: "🦄"
  }
}`,...g.parameters?.docs?.source}}},v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
  name: "跟随字号",
  render: () => <Stack spacing={1.5} sx={{
    p: 2
  }}>
      {["1rem", "1.5rem", "2rem"].map(fontSize => <Typography key={fontSize} sx={{
      fontSize
    }}>
          {sampleEmojis.map(emoji => <EmojiIcon emoji={emoji} key={emoji} />)}
        </Typography>)}
    </Stack>
}`,...v.parameters?.docs?.source}}},y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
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
}`,...y.parameters?.docs?.source}}},b=[`Default`,`FallbackEmoji`,`FontSizes`,`AllItemIcons`]}))();export{y as AllItemIcons,h as Default,g as FallbackEmoji,v as FontSizes,b as __namedExportsOrder,m as default};