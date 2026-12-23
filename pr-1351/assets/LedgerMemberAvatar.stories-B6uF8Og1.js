import{i as e}from"./preload-helper-D2yxXLVK.js";import{t}from"./jsx-runtime-Dwpk6tgA.js";import{n,t as r}from"./Box-B1nbfIRq.js";import{n as i,t as a}from"./Stack-dP4jPzy-.js";import{n as o,t as s}from"./LedgerMemberAvatar-CgDwUx2E.js";var c,l,u,d,f;e((()=>{c=t(),r(),a(),o(),l={title:`Molecules/Ledgers/LedgerMemberAvatar`},u={name:`成员（个性色）与待邀请成员`,render:()=>(0,c.jsxs)(i,{direction:`row`,spacing:1.5,children:[[`amber`,`sakura`].map(e=>(0,c.jsx)(n,{sx:d,children:(0,c.jsx)(s,{avatarUrl:null,displayColor:e})},e)),(0,c.jsx)(n,{sx:d,children:(0,c.jsx)(s,{variant:`placeholder`})})]})},d={height:30,width:30},u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  name: "成员（个性色）与待邀请成员",
  render: () => <Stack direction="row" spacing={1.5}>
      {(["amber", "sakura"] as const).map(color => <Box key={color} sx={avatarBoxSx}>
          <LedgerMemberAvatar avatarUrl={null} displayColor={color} />
        </Box>)}
      <Box sx={avatarBoxSx}>
        <LedgerMemberAvatar variant="placeholder" />
      </Box>
    </Stack>
}`,...u.parameters?.docs?.source}}},f=[`Variants`]}))();export{u as Variants,f as __namedExportsOrder,l as default};