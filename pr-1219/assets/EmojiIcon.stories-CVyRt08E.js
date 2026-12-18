import{i as e}from"./preload-helper-D2yxXLVK.js";import{t}from"./jsx-runtime-Dwpk6tgA.js";import{n,t as r}from"./Typography-CBicx9N4.js";import{n as i,t as a}from"./Stack-Db2VWOVU.js";import{n as o,t as s}from"./EmojiIcon-BdUt7DAO.js";var c,l,u,d,f,p,m;e((()=>{c=t(),a(),r(),o(),l={title:`Atoms/Icons/EmojiIcon`,component:s,args:{emoji:`🛒`}},u={name:`有图标（超市）`},d={name:`没有图标时显示 emoji`,args:{emoji:`📦`}},f=[`🍽️`,`🛒`,`🚃`,`🏠`,`💊`,`💰`,`💴`,`🏦`,`💳`,`🏪`,`📦`],p={name:`跟随字号`,render:()=>(0,c.jsx)(i,{spacing:1.5,sx:{p:2},children:[`1rem`,`1.5rem`,`2rem`].map(e=>(0,c.jsx)(n,{sx:{fontSize:e},children:f.map(e=>(0,c.jsx)(s,{emoji:e},e))},e))})},u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  name: "有图标（超市）"
}`,...u.parameters?.docs?.source}}},d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  name: "没有图标时显示 emoji",
  args: {
    emoji: "📦"
  }
}`,...d.parameters?.docs?.source}}},p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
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
}`,...p.parameters?.docs?.source}}},m=[`Default`,`FallbackEmoji`,`FontSizes`]}))();export{u as Default,d as FallbackEmoji,p as FontSizes,m as __namedExportsOrder,l as default};