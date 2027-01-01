import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{a as ee,r}from"./navigation-CkPdfyZ5.js";import{t as i}from"./jsx-runtime-Dwpk6tgA.js";import{n as te,t as a}from"./translate-DhYVcoA5.js";import{n as o,t as s}from"./Typography-B-bBDio_.js";import{n as c,t as l}from"./Box-CkNDFXJd.js";import{n as u,t as d}from"./Button-BQfBXm2g.js";import{n as f,t as ne}from"./theme-CrXK-d6M.js";import{S as p,l as m}from"./paths-CijMsHRG.js";import{s as re}from"./user-CPf5wmUz.js";import{t as h}from"./userThemeTokens-CbJ1_qK4.js";import{C as ie,U as g,W as ae,f as oe,g as _,w as v}from"./iframe-C22axNA8.js";import{n as y,t as b}from"./Stack-3DUK6jHs.js";import{n as x,t as se}from"./SoftCard-BU2xaHWj.js";import{n as S,t as C}from"./link-Du4AGLbo.js";import{n as w,t as ce}from"./ArrowBackRounded-xhTdXPFp.js";import{M as le,N as T,t as ue}from"./ledger-DHDTHKN_.js";import{n as de,t as fe}from"./LedgerInviteIdentityNotice-CCA0N7_f.js";import{n as pe,r as me}from"./celebrationMotion-uJxpPq0J.js";import{n as he,t as ge}from"./clientMutation-CgY5cANt.js";import{n as _e,t as ve}from"./image-CB1Ao1Qg.js";import{i as ye,n as be,r as xe,t as Se}from"./fullViewportPageBackgroundSx-IMK4zP29.js";import{n as Ce,t as we}from"./HomeRounded-DyZBFjUL.js";import{n as E,t as D}from"./LedgerInviteRoleRow-DH7EoOOa.js";import{n as O,t as k}from"./launchCelebration-DHfP6MD_.js";function A({exitHref:e=p.dashboard,preview:t,token:n}){let r=ee(),[i,a]=(0,N.useState)(!1),[s,l]=(0,N.useState)(null),[d,f]=(0,N.useState)(!1),m=(0,N.useRef)(null),h=(0,N.useRef)(0);(0,N.useEffect)(()=>()=>window.clearTimeout(h.current),[]);let g=t.status===`already_member`,_=t.status===`invalid`||t.status===`revoked`||t.status===`accepted`,v=!_&&!g,b=v&&t.isPlaceholderBound?t.placeholderDisplayName:null,x=_?{alt:`邀请已失效插图`,src:`/assets/ledger-invite/invite-invalid.png`}:g?P:{alt:`邀请加入账本插图`,src:`/assets/kura-invite/invite_illustration.png`};async function C(e){if(e.preventDefault(),i)return;l(null),a(!0);let t=await ge({fallbackErrorMessage:T[le.acceptFailed],init:{body:JSON.stringify({token:n}),headers:{"Content-Type":`application/json`},method:`POST`},networkErrorMessage:`加入账本失败，请检查网络后重试。`,onSuccess:w,url:`/api/ledger-invites/accept`});t.ok||(l(t.errorMessage),a(!1))}function w(){f(!0),r.prefetch(p.dashboard);let e=m.current?.getBoundingClientRect();O({origin:e?{x:(e.left+e.width/2)/window.innerWidth,y:(e.top+e.height*.45)/window.innerHeight}:void 0,pattern:`burst`,themeKey:re}),h.current=window.setTimeout(()=>{r.push(p.dashboard),r.refresh()},ne.motion.celebration.joinNavigateDelay)}return(0,M.jsxs)(M.Fragment,{children:[(0,M.jsx)(c,{"aria-hidden":`true`,sx:Se}),(0,M.jsx)(xe,{maxWidth:`xs`,sx:L,children:(0,M.jsxs)(y,{spacing:2.5,sx:{minHeight:`100dvh`,py:2},children:[(0,M.jsxs)(c,{"data-testid":`ledger-invite-page-illustration-slot`,ref:m,sx:R,children:[d?null:(0,M.jsx)(j,{priority:!0,...x}),v?(0,M.jsx)(c,{hidden:!d,sx:d?I:void 0,children:(0,M.jsx)(j,{...P,alt:d?P.alt:``})}):null,(0,M.jsx)(ae,{"aria-label":`返回`,component:S,href:e,sx:z,children:(0,M.jsx)(ce,{})})]}),(0,M.jsxs)(y,{spacing:1,sx:{textAlign:`center`},children:[(0,M.jsx)(o,{component:`h1`,variant:`h4`,sx:{fontWeight:800},children:_?`邀请已失效`:g?`你已经加入该账本`:`邀请你加入账本`}),(0,M.jsx)(o,{color:`textSecondary`,children:_?`该邀请链接已经失效，请联系管理员重新发送邀请。`:g?`当前账号已经是该账本成员，无需再次加入。`:`${t.inviterName??`账本管理员`} 邀请你共同记录生活。`})]}),!_&&t.ledgerName?(0,M.jsx)(se,{sx:{p:2.25},children:(0,M.jsxs)(y,{spacing:1.75,children:[(0,M.jsxs)(y,{direction:`row`,spacing:1.2,sx:{alignItems:`center`},children:[(0,M.jsx)(c,{sx:B,children:(0,M.jsx)(we,{})}),(0,M.jsx)(o,{variant:`h5`,sx:{fontWeight:800},children:t.ledgerName})]}),(0,M.jsx)(D,{role:t.inviteRole??`member`}),(0,M.jsx)(o,{color:`textSecondary`,variant:`body2`,children:F[t.inviteRole??`member`]}),b?(0,M.jsx)(fe,{name:b}):null]})}):null,(0,M.jsx)(y,{spacing:1.25,sx:{mt:`auto`},children:_?(0,M.jsx)(u,{component:S,href:e,variant:`contained`,children:`返回首页`}):g?(0,M.jsx)(u,{component:S,href:p.dashboard,variant:`contained`,children:`进入账本`}):(0,M.jsxs)(y,{direction:`row`,spacing:1.25,children:[(0,M.jsx)(u,{component:S,href:e,sx:{flex:1},variant:`outlined`,children:`取消`}),(0,M.jsx)(c,{component:`form`,onSubmit:C,sx:{flex:1},children:(0,M.jsx)(ie,{fullWidth:!0,pending:i,pendingLabel:te(`actionPending.join`),type:`submit`,variant:`contained`,children:`加入账本`})})]})})]})}),(0,M.jsx)(oe,{description:s??void 0,onClose:()=>l(null),open:s!==null,title:`加入账本失败`})]})}function j({alt:e,priority:t=!1,src:n}){return(0,M.jsx)(_e,{alt:e,fill:!0,loading:t?void 0:`eager`,priority:t,sizes:`(max-width: 600px) 100vw, 420px`,src:n,style:{objectFit:`cover`,objectPosition:`top right`}})}var M,N,P,F,I,L,R,z,B,Te=t((()=>{M=i(),w(),Ce(),l(),d(),v(),a(),g(),b(),s(),ve(),C(),r(),N=e(n()),x(),m(),he(),E(),de(),me(),k(),_(),ue(),ye(),be(),f(),h(),P={alt:`已经加入账本插图`,src:`/assets/ledger-invite/invite-joined.png`},F={admin:`加入后可管理账本、成员与基础设置，并共同记录数据。`,member:`加入后可共同查看和记录该账本的数据。`,viewer:`加入后可查看该账本的数据，但不能新增或修改记录。`},I={...pe,inset:0,position:`absolute`},L={px:{xs:1.5,sm:2}},R={borderRadius:`0 0 28px 28px`,minHeight:280,mt:{xs:-2,sm:-3},mx:{xs:-1.5,sm:-2},overflow:`hidden`,position:`relative`},z={"@media (hover: hover)":{"&:hover":{bgcolor:`rgba(255, 255, 255, 0.95)`}},bgcolor:`rgba(255, 255, 255, 0.85)`,boxShadow:2,color:`text.primary`,left:12,position:`absolute`,top:12},B={alignItems:`center`,bgcolor:`var(--user-theme-icon-badge-bg)`,borderRadius:`50%`,color:`var(--user-theme-icon-badge-color)`,display:`inline-flex`,flexShrink:0,height:44,justifyContent:`center`,width:44,"& .MuiSvgIcon-root":{fontSize:24}},A.__docgenInfo={description:``,methods:[],displayName:`LedgerInviteTemplate`,props:{exitHref:{required:!1,tsType:{name:`string`},description:``,defaultValue:{value:`routePaths.dashboard`,computed:!0}},preview:{required:!0,tsType:{name:`LedgerInvitePreview`},description:``},token:{required:!0,tsType:{name:`string`},description:``}}}})),V,H,U,W,G,K,q,J,Y,X,Z,Q,$;t((()=>{Te(),{userEvent:V,within:H}=__STORYBOOK_MODULE_TEST__,U={title:`Templates/Ledgers/LedgerInvite`,component:A,args:{preview:{inviteRole:`member`,inviterName:`淞文`,isPlaceholderBound:!1,ledgerName:`家庭账本`,placeholderDisplayName:null,status:`valid`},token:`storybook-invite-token`},parameters:{layout:`fullscreen`}},W={},G={name:`加入成功的庆祝`,beforeEach(){let e=window.fetch;return window.fetch=async()=>Response.json({ok:!0}),()=>{window.fetch=e}},play:async({canvasElement:e})=>{let t=H(e);await V.click(t.getByRole(`button`,{name:`加入账本`})),await t.findByRole(`img`,{name:`已经加入账本插图`})}},K={args:{preview:{inviteRole:`admin`,inviterName:`淞文`,isPlaceholderBound:!1,ledgerName:`家庭账本`,placeholderDisplayName:null,status:`valid`}}},q={args:{preview:{inviteRole:`viewer`,inviterName:`淞文`,isPlaceholderBound:!1,ledgerName:`家庭账本`,placeholderDisplayName:null,status:`valid`}}},J={args:{preview:{inviteRole:`member`,inviterName:`淞文`,isPlaceholderBound:!1,ledgerName:`家庭账本`,placeholderDisplayName:null,status:`already_member`}}},Y={args:{preview:{inviteRole:null,inviterName:null,isPlaceholderBound:!1,ledgerName:null,placeholderDisplayName:null,status:`invalid`}}},X={args:{preview:{inviteRole:null,inviterName:null,isPlaceholderBound:!1,ledgerName:null,placeholderDisplayName:null,status:`revoked`}}},Z={name:`绑定待邀请成员（以某人身份加入）`,args:{preview:{inviteRole:`member`,inviterName:`淞文`,isPlaceholderBound:!0,ledgerName:`家庭账本`,placeholderDisplayName:`奶奶`,status:`valid`}}},Q={...Z,name:`绑定待邀请成员（移动端）`,parameters:{layout:`fullscreen`,viewport:{defaultViewport:`mobile2`}}},W.parameters={...W.parameters,docs:{...W.parameters?.docs,source:{originalSource:`{}`,...W.parameters?.docs?.source}}},G.parameters={...G.parameters,docs:{...G.parameters?.docs,source:{originalSource:`{
  name: "加入成功的庆祝",
  beforeEach() {
    const originalFetch = window.fetch;
    window.fetch = async () => Response.json({
      ok: true
    });
    return () => {
      window.fetch = originalFetch;
    };
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", {
      name: "加入账本"
    }));
    await canvas.findByRole("img", {
      name: "已经加入账本插图"
    });
  }
}`,...G.parameters?.docs?.source},description:{story:`点「加入账本」成功后：插画换成「已加入」猫咪并放礼花，约 1.3 秒后进入首页。`,...G.parameters?.docs?.description}}},K.parameters={...K.parameters,docs:{...K.parameters?.docs,source:{originalSource:`{
  args: {
    preview: {
      inviteRole: "admin",
      inviterName: "淞文",
      isPlaceholderBound: false,
      ledgerName: "家庭账本",
      placeholderDisplayName: null,
      status: "valid"
    }
  }
}`,...K.parameters?.docs?.source}}},q.parameters={...q.parameters,docs:{...q.parameters?.docs,source:{originalSource:`{
  args: {
    preview: {
      inviteRole: "viewer",
      inviterName: "淞文",
      isPlaceholderBound: false,
      ledgerName: "家庭账本",
      placeholderDisplayName: null,
      status: "valid"
    }
  }
}`,...q.parameters?.docs?.source}}},J.parameters={...J.parameters,docs:{...J.parameters?.docs,source:{originalSource:`{
  args: {
    preview: {
      inviteRole: "member",
      inviterName: "淞文",
      isPlaceholderBound: false,
      ledgerName: "家庭账本",
      placeholderDisplayName: null,
      status: "already_member"
    }
  }
}`,...J.parameters?.docs?.source}}},Y.parameters={...Y.parameters,docs:{...Y.parameters?.docs,source:{originalSource:`{
  args: {
    preview: {
      inviteRole: null,
      inviterName: null,
      isPlaceholderBound: false,
      ledgerName: null,
      placeholderDisplayName: null,
      status: "invalid"
    }
  }
}`,...Y.parameters?.docs?.source}}},X.parameters={...X.parameters,docs:{...X.parameters?.docs,source:{originalSource:`{
  args: {
    preview: {
      inviteRole: null,
      inviterName: null,
      isPlaceholderBound: false,
      ledgerName: null,
      placeholderDisplayName: null,
      status: "revoked"
    }
  }
}`,...X.parameters?.docs?.source}}},Z.parameters={...Z.parameters,docs:{...Z.parameters?.docs,source:{originalSource:`{
  name: "绑定待邀请成员（以某人身份加入）",
  args: {
    preview: {
      inviteRole: "member",
      inviterName: "淞文",
      isPlaceholderBound: true,
      ledgerName: "家庭账本",
      placeholderDisplayName: "奶奶",
      status: "valid"
    }
  }
}`,...Z.parameters?.docs?.source}}},Q.parameters={...Q.parameters,docs:{...Q.parameters?.docs,source:{originalSource:`{
  ...PlaceholderBound,
  name: "绑定待邀请成员（移动端）",
  parameters: {
    layout: "fullscreen",
    viewport: {
      defaultViewport: "mobile2"
    }
  }
}`,...Q.parameters?.docs?.source}}},$=[`Valid`,`JoinCelebration`,`Admin`,`Viewer`,`AlreadyMember`,`Invalid`,`Revoked`,`PlaceholderBound`,`PlaceholderBoundMobile`]}))();export{K as Admin,J as AlreadyMember,Y as Invalid,G as JoinCelebration,Z as PlaceholderBound,Q as PlaceholderBoundMobile,X as Revoked,W as Valid,q as Viewer,$ as __namedExportsOrder,U as default};