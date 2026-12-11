import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{t as r}from"./jsx-runtime-Dwpk6tgA.js";import{n as i,t as a}from"./Typography-B_0Lz4TE.js";import{F as o,I as s,R as c,z as l}from"./iframe-uvhMYmTx.js";import{n as u,t as d}from"./Stack-CedAN9w3.js";import{n as f,t as p}from"./BottomSheetDrawer-BmyINbVK.js";var m,h,g,_,v;t((()=>{m=r(),h=e(n()),c(),o(),d(),a(),f(),g={title:`Molecules/UI/BottomSheetDrawer`,component:p,args:{open:!0,onClose:()=>{}}},_={name:`跟手拖动、回弹与关闭`,render:function(e){let[t,n]=(0,h.useState)(!0);return(0,m.jsxs)(m.Fragment,{children:[(0,m.jsx)(s,{onClick:()=>n(!0),children:`打开抽屉`}),(0,m.jsx)(p,{...e,open:t,onClose:()=>n(!1),children:(0,m.jsxs)(u,{sx:{height:420,p:2,minHeight:0},children:[(0,m.jsxs)(l,{"data-bottom-sheet-drag-header":!0,sx:{py:2},children:[(0,m.jsx)(i,{variant:`h6`,children:`拖动此处`}),(0,m.jsx)(i,{color:`textSecondary`,children:`向下拖动可关闭，距离不足会回弹。`})]}),(0,m.jsx)(l,{sx:{flex:1,overflowY:`auto`},children:Array.from({length:20},(e,t)=>(0,m.jsxs)(i,{sx:{py:1.5},children:[`滚动内容 `,t+1]},t))})]})})]})}},_.parameters={..._.parameters,docs:{..._.parameters?.docs,source:{originalSource:`{
  name: "跟手拖动、回弹与关闭",
  render: function DraggableDrawer(args) {
    const [open, setOpen] = useState(true);
    return <>
        <Button onClick={() => setOpen(true)}>打开抽屉</Button>
        <BottomSheetDrawer {...args} open={open} onClose={() => setOpen(false)}>
          <Stack sx={{
          height: 420,
          p: 2,
          minHeight: 0
        }}>
            <Box data-bottom-sheet-drag-header sx={{
            py: 2
          }}>
              <Typography variant="h6">拖动此处</Typography>
              <Typography color="textSecondary">
                向下拖动可关闭，距离不足会回弹。
              </Typography>
            </Box>
            <Box sx={{
            flex: 1,
            overflowY: "auto"
          }}>
              {Array.from({
              length: 20
            }, (_, index) => <Typography key={index} sx={{
              py: 1.5
            }}>
                  滚动内容 {index + 1}
                </Typography>)}
            </Box>
          </Stack>
        </BottomSheetDrawer>
      </>;
  }
}`,..._.parameters?.docs?.source}}},v=[`Draggable`]}))();export{_ as Draggable,v as __namedExportsOrder,g as default};