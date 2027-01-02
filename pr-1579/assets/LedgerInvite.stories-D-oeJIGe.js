import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{a as ee,r}from"./navigation-CkPdfyZ5.js";import{t as i}from"./jsx-runtime-Dwpk6tgA.js";import{n as a,r as o}from"./translate-C_adxyA4.js";import{n as s,t as c}from"./Typography-B-bBDio_.js";import{n as l,t as u}from"./Box-CkNDFXJd.js";import{n as d,t as f}from"./Button-BQfBXm2g.js";import{n as p,t as te}from"./theme-DrcbLtFT.js";import{r as m,t as h}from"./translatedMessages-b_0bFZwk.js";import{S as g,l as _}from"./paths-BNJZiqwx.js";import{s as v}from"./user-Dkw8YIep.js";import{t as y}from"./userThemeTokens-DXNSC3JG.js";import{C as ne,U as b,W as re,f as ie,g as x,w as S}from"./iframe-C1rAkDcx.js";import{n as C,t as w}from"./Stack-3DUK6jHs.js";import{n as T,t as ae}from"./SoftCard-Dfsls1SS.js";import{n as E,t as oe}from"./link-Du4AGLbo.js";import{n as se,t as ce}from"./ArrowBackRounded-xhTdXPFp.js";import{M as le,N as ue,t as de}from"./ledger-Usk3LRD5.js";import{n as fe,t as pe}from"./LedgerInviteIdentityNotice-D7p3BMsx.js";import{n as me,r as he}from"./celebrationMotion-uJxpPq0J.js";import{n as ge,t as _e}from"./clientMutation-CgY5cANt.js";import{n as ve,t as ye}from"./image-cf8kr6j-.js";import{n as be,t as xe}from"./HomeRounded-DyZBFjUL.js";import{n as Se,t as Ce}from"./LedgerInviteRoleRow-PDqDQzLU.js";import{n as D,t as O}from"./launchCelebration-Bht-86V7.js";import{i as k,n as we,r as Te,t as Ee}from"./fullViewportPageBackgroundSx-ZNgbtzbr.js";function A({exitHref:e=g.dashboard,preview:t,token:n}){let r=ee(),[i,a]=(0,N.useState)(!1),[c,u]=(0,N.useState)(null),[f,p]=(0,N.useState)(!1),m=(0,N.useRef)(null),h=(0,N.useRef)(0);(0,N.useEffect)(()=>()=>window.clearTimeout(h.current),[]);let _=t.status===`already_member`,y=t.status===`invalid`||t.status===`revoked`||t.status===`accepted`,b=!y&&!_,x=b&&t.isPlaceholderBound?t.placeholderDisplayName:null,S=y?{alt:o(`ledgerUi.LedgerInvite.expiredAlt`),src:`/assets/ledger-invite/invite-invalid.png`}:_?P:{alt:o(`ledgerUi.LedgerInvite.inviteAlt`),src:`/assets/kura-invite/invite_illustration.png`};async function w(e){if(e.preventDefault(),i)return;u(null),a(!0);let t=await _e({fallbackErrorMessage:ue[le.acceptFailed],init:{body:JSON.stringify({token:n}),headers:{"Content-Type":`application/json`},method:`POST`},networkErrorMessage:o(`ledgerUi.LedgerInvite.networkErrorMessage`),onSuccess:T,url:`/api/ledger-invites/accept`});t.ok||(u(t.errorMessage),a(!1))}function T(){p(!0),r.prefetch(g.dashboard);let e=m.current?.getBoundingClientRect();D({origin:e?{x:(e.left+e.width/2)/window.innerWidth,y:(e.top+e.height*.45)/window.innerHeight}:void 0,pattern:`burst`,themeKey:v}),h.current=window.setTimeout(()=>{r.push(g.dashboard),r.refresh()},te.motion.celebration.joinNavigateDelay)}return(0,M.jsxs)(M.Fragment,{children:[(0,M.jsx)(l,{"aria-hidden":`true`,sx:Ee}),(0,M.jsx)(Te,{maxWidth:`xs`,sx:L,children:(0,M.jsxs)(C,{spacing:2.5,sx:{minHeight:`100dvh`,py:2},children:[(0,M.jsxs)(l,{"data-testid":`ledger-invite-page-illustration-slot`,ref:m,sx:R,children:[f?null:(0,M.jsx)(j,{priority:!0,...S}),b?(0,M.jsx)(l,{hidden:!f,sx:f?I:void 0,children:(0,M.jsx)(j,{...P,alt:f?P.alt:``})}):null,(0,M.jsx)(re,{"aria-label":o(`ledgerUi.LedgerInvite.back`),component:E,href:e,sx:z,children:(0,M.jsx)(ce,{})})]}),(0,M.jsxs)(C,{spacing:1,sx:{textAlign:`center`},children:[(0,M.jsx)(s,{component:`h1`,variant:`h4`,sx:{fontWeight:800},children:o(y?`ledgerUi.LedgerInvite.expiredTitle`:_?`ledgerUi.LedgerInvite.joinedTitle`:`ledgerUi.LedgerInvite.inviteTitle`)}),(0,M.jsx)(s,{color:`textSecondary`,children:y?o(`ledgerUi.LedgerInvite.expiredDescription`):_?o(`ledgerUi.LedgerInvite.joinedDescription`):o(`ledgerUi.LedgerInvite.invitedBy`,{inviterName:t.inviterName??o(`ledgerUi.LedgerInvite.defaultInviter`)})})]}),!y&&t.ledgerName?(0,M.jsx)(ae,{sx:{p:2.25},children:(0,M.jsxs)(C,{spacing:1.75,children:[(0,M.jsxs)(C,{direction:`row`,spacing:1.2,sx:{alignItems:`center`},children:[(0,M.jsx)(l,{sx:B,children:(0,M.jsx)(xe,{})}),(0,M.jsx)(s,{variant:`h5`,sx:{fontWeight:800},children:t.ledgerName})]}),(0,M.jsx)(Ce,{role:t.inviteRole??`member`}),(0,M.jsx)(s,{color:`textSecondary`,variant:`body2`,children:F[t.inviteRole??`member`]}),x?(0,M.jsx)(pe,{name:x}):null]})}):null,(0,M.jsx)(C,{spacing:1.25,sx:{mt:`auto`},children:y?(0,M.jsx)(d,{component:E,href:e,variant:`contained`,children:o(`ledgerUi.LedgerInvite.backToHome`)}):_?(0,M.jsx)(d,{component:E,href:g.dashboard,variant:`contained`,children:o(`ledgerUi.LedgerInvite.openLedger`)}):(0,M.jsxs)(C,{direction:`row`,spacing:1.25,children:[(0,M.jsx)(d,{component:E,href:e,sx:{flex:1},variant:`outlined`,children:o(`ledgerUi.LedgerInvite.cancel`)}),(0,M.jsx)(l,{component:`form`,onSubmit:w,sx:{flex:1},children:(0,M.jsx)(ne,{fullWidth:!0,pending:i,pendingLabel:o(`actionPending.join`),type:`submit`,variant:`contained`,children:o(`ledgerUi.LedgerInvite.join`)})})]})})]})}),(0,M.jsx)(ie,{description:c??void 0,onClose:()=>u(null),open:c!==null,title:o(`ledgerUi.LedgerInvite.joinFailed`)})]})}function j({alt:e,priority:t=!1,src:n}){return(0,M.jsx)(ve,{alt:e,fill:!0,loading:t?void 0:`eager`,priority:t,sizes:`(max-width: 600px) 100vw, 420px`,src:n,style:{objectFit:`cover`,objectPosition:`top right`}})}var M,N,P,F,I,L,R,z,B,De=t((()=>{M=i(),se(),be(),u(),f(),S(),a(),h(),b(),w(),c(),ye(),oe(),r(),N=e(n()),T(),_(),ge(),Se(),fe(),he(),O(),x(),de(),k(),we(),p(),y(),P={get alt(){return o(`ledgerUi.LedgerInvite.joinedAlt`)},src:`/assets/ledger-invite/invite-joined.png`},F=m({admin:`ledgerUi.LedgerInvite.roleAdmin`,member:`ledgerUi.LedgerInvite.roleMember`,viewer:`ledgerUi.LedgerInvite.roleViewer`}),I={...me,inset:0,position:`absolute`},L={px:{xs:1.5,sm:2}},R={borderRadius:`0 0 28px 28px`,minHeight:280,mt:{xs:-2,sm:-3},mx:{xs:-1.5,sm:-2},overflow:`hidden`,position:`relative`},z={"@media (hover: hover)":{"&:hover":{bgcolor:`rgba(255, 255, 255, 0.95)`}},bgcolor:`rgba(255, 255, 255, 0.85)`,boxShadow:2,color:`text.primary`,left:12,position:`absolute`,top:12},B={alignItems:`center`,bgcolor:`var(--user-theme-icon-badge-bg)`,borderRadius:`50%`,color:`var(--user-theme-icon-badge-color)`,display:`inline-flex`,flexShrink:0,height:44,justifyContent:`center`,width:44,"& .MuiSvgIcon-root":{fontSize:24}},A.__docgenInfo={description:``,methods:[],displayName:`LedgerInviteTemplate`,props:{exitHref:{required:!1,tsType:{name:`string`},description:``,defaultValue:{value:`routePaths.dashboard`,computed:!0}},preview:{required:!0,tsType:{name:`LedgerInvitePreview`},description:``},token:{required:!0,tsType:{name:`string`},description:``}}}})),V,H,U,W,G,K,q,J,Y,X,Z,Q,$;t((()=>{De(),{userEvent:V,within:H}=__STORYBOOK_MODULE_TEST__,U={title:`Templates/Ledgers/LedgerInvite`,component:A,args:{preview:{inviteRole:`member`,inviterName:`淞文`,isPlaceholderBound:!1,ledgerName:`家庭账本`,placeholderDisplayName:null,status:`valid`},token:`storybook-invite-token`},parameters:{layout:`fullscreen`}},W={},G={name:`加入成功的庆祝`,beforeEach(){let e=window.fetch;return window.fetch=async()=>Response.json({ok:!0}),()=>{window.fetch=e}},play:async({canvasElement:e})=>{let t=H(e);await V.click(t.getByRole(`button`,{name:`加入账本`})),await t.findByRole(`img`,{name:`已经加入账本插图`})}},K={args:{preview:{inviteRole:`admin`,inviterName:`淞文`,isPlaceholderBound:!1,ledgerName:`家庭账本`,placeholderDisplayName:null,status:`valid`}}},q={args:{preview:{inviteRole:`viewer`,inviterName:`淞文`,isPlaceholderBound:!1,ledgerName:`家庭账本`,placeholderDisplayName:null,status:`valid`}}},J={args:{preview:{inviteRole:`member`,inviterName:`淞文`,isPlaceholderBound:!1,ledgerName:`家庭账本`,placeholderDisplayName:null,status:`already_member`}}},Y={args:{preview:{inviteRole:null,inviterName:null,isPlaceholderBound:!1,ledgerName:null,placeholderDisplayName:null,status:`invalid`}}},X={args:{preview:{inviteRole:null,inviterName:null,isPlaceholderBound:!1,ledgerName:null,placeholderDisplayName:null,status:`revoked`}}},Z={name:`绑定待邀请成员（以某人身份加入）`,args:{preview:{inviteRole:`member`,inviterName:`淞文`,isPlaceholderBound:!0,ledgerName:`家庭账本`,placeholderDisplayName:`奶奶`,status:`valid`}}},Q={...Z,name:`绑定待邀请成员（移动端）`,parameters:{layout:`fullscreen`,viewport:{defaultViewport:`mobile2`}}},W.parameters={...W.parameters,docs:{...W.parameters?.docs,source:{originalSource:`{}`,...W.parameters?.docs?.source}}},G.parameters={...G.parameters,docs:{...G.parameters?.docs,source:{originalSource:`{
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