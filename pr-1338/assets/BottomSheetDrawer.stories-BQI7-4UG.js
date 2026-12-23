import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{t as r}from"./jsx-runtime-Dwpk6tgA.js";import{n as i,t as a}from"./Typography-DLH4-vzn.js";import{n as o,t as s}from"./Box-B1nbfIRq.js";import{n as c,t as l}from"./TextField-BQpW-LAr.js";import{n as u,t as d}from"./Button-CnEcsEGd.js";import{n as f,t as p}from"./Stack-dP4jPzy-.js";import{n as m,t as h}from"./BottomSheetDrawer-BdE9Q2Eu.js";var g,_,v,y,b;t((()=>{g=r(),_=e(n()),s(),d(),p(),l(),a(),m(),v={title:`Molecules/UI/BottomSheetDrawer`,component:h,args:{open:!0,onClose:()=>{}}},y={name:`跟手拖动、回弹与关闭`,render:function(e){let[t,n]=(0,_.useState)(!0);return(0,g.jsxs)(g.Fragment,{children:[(0,g.jsx)(u,{onClick:()=>n(!0),children:`打开抽屉`}),(0,g.jsx)(h,{...e,open:t,onClose:()=>n(!1),children:(0,g.jsxs)(f,{sx:{height:420,p:2,minHeight:0},children:[(0,g.jsxs)(o,{"data-bottom-sheet-drag-header":!0,sx:{py:2},children:[(0,g.jsx)(i,{variant:`h6`,children:`拖动此处`}),(0,g.jsx)(i,{color:`textSecondary`,children:`向下拖动可关闭，距离不足会回弹。`})]}),(0,g.jsxs)(o,{sx:{flex:1,overflowY:`auto`},children:[(0,g.jsx)(c,{fullWidth:!0,label:`输入以打开键盘`,size:`small`}),Array.from({length:20},(e,t)=>(0,g.jsxs)(i,{sx:{py:1.5},children:[`滚动内容 `,t+1]},t))]})]})})]})}},y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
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
              <TextField fullWidth label="输入以打开键盘" size="small" />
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
}`,...y.parameters?.docs?.source}}},b=[`Draggable`]}))();export{y as Draggable,b as __namedExportsOrder,v as default};