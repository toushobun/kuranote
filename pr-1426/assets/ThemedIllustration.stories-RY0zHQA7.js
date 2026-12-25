import{i as e}from"./preload-helper-D2yxXLVK.js";import{t}from"./jsx-runtime-Dwpk6tgA.js";import{d as n}from"./user-DBaVdPQN.js";import{t as r}from"./userThemeTokens-DIeDsZsX.js";import{b as i,y as a}from"./iframe-BXpGdX7S.js";import{n as o,t as s}from"./Stack-dP4jPzy-.js";import{n as c,t as l}from"./ThemedIllustration-B6TS8Sus.js";var u,d,f,p;e((()=>{u=t(),s(),i(),r(),c(),d={title:`Molecules/UI/ThemedIllustration`,component:l,args:{alt:`小店和门口的猫咪`,assetPath:`/assets/kura-merchant-empty/merchant_empty`,sx:{maxWidth:`100%`,width:240}}},f={name:`全部主题`,render:e=>(0,u.jsx)(o,{direction:`row`,sx:{flexWrap:`wrap`,gap:2},children:n.map(t=>(0,u.jsx)(a,{initialThemeKey:t,children:(0,u.jsx)(l,{...e})},t))})},f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  name: "全部主题",
  render: args => <Stack direction="row" sx={{
    flexWrap: "wrap",
    gap: 2
  }}>
      {userThemeKeys.map(themeKey => <UserThemeProvider key={themeKey} initialThemeKey={themeKey}>
          <ThemedIllustration {...args} />
        </UserThemeProvider>)}
    </Stack>
}`,...f.parameters?.docs?.source}}},p=[`AllThemes`]}))();export{f as AllThemes,p as __namedExportsOrder,d as default};