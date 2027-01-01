import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{a as r,r as i}from"./navigation-CkPdfyZ5.js";import{t as a}from"./jsx-runtime-Dwpk6tgA.js";import{n as o,t as s}from"./translate-BO3uYHiP.js";import{n as c,t as l}from"./Typography-B-bBDio_.js";import{n as u,t as d}from"./Box-CkNDFXJd.js";import{n as f,t as p}from"./Button-BQfBXm2g.js";import{n as m,t as ee}from"./theme-CrXK-d6M.js";import{S as h,l as g}from"./paths-Btoua7ml.js";import{s as te}from"./user-Cl3TIEzD.js";import{t as _}from"./userThemeTokens-CFcGuNsi.js";import{C as ne,U as v,W as re,f as ie,g as y,w as b}from"./iframe-B6yMMdMh.js";import{n as x,t as S}from"./Stack-3DUK6jHs.js";import{n as C,t as ae}from"./SoftCard-BU2xaHWj.js";import{n as w,t as T}from"./link-Du4AGLbo.js";import{n as E,t as oe}from"./ArrowBackRounded-xhTdXPFp.js";import{M as se,N as ce,t as le}from"./ledger-D-H4bh6U.js";import{n as ue,t as de}from"./LedgerInviteIdentityNotice-BlsoXIbD.js";import{n as fe,r as pe}from"./celebrationMotion-uJxpPq0J.js";import{n as me,t as he}from"./clientMutation-CgY5cANt.js";import{n as ge,t as _e}from"./image-D0X8pkbx.js";import{i as ve,n as ye,r as be,t as D}from"./fullViewportPageBackgroundSx-IMK4zP29.js";import{n as xe,t as Se}from"./HomeRounded-DyZBFjUL.js";import{n as Ce,t as O}from"./LedgerInviteRoleRow-C2o9JoUZ.js";import{n as k,t as we}from"./launchCelebration-Dj3BIVQT.js";function A({exitHref:e=h.dashboard,preview:t,token:n}){let i=r(),[a,s]=(0,N.useState)(!1),[l,d]=(0,N.useState)(null),[p,m]=(0,N.useState)(!1),g=(0,N.useRef)(null),_=(0,N.useRef)(0);(0,N.useEffect)(()=>()=>window.clearTimeout(_.current),[]);let v=t.status===`already_member`,y=t.status===`invalid`||t.status===`revoked`||t.status===`accepted`,b=!y&&!v,S=b&&t.isPlaceholderBound?t.placeholderDisplayName:null,C=y?{alt:o(`ledgerUi.LedgerInvite.expiredAlt`),src:`/assets/ledger-invite/invite-invalid.png`}:v?P:{alt:o(`ledgerUi.LedgerInvite.inviteAlt`),src:`/assets/kura-invite/invite_illustration.png`};async function T(e){if(e.preventDefault(),a)return;d(null),s(!0);let t=await he({fallbackErrorMessage:ce[se.acceptFailed],init:{body:JSON.stringify({token:n}),headers:{"Content-Type":`application/json`},method:`POST`},networkErrorMessage:o(`ledgerUi.LedgerInvite.networkErrorMessage`),onSuccess:E,url:`/api/ledger-invites/accept`});t.ok||(d(t.errorMessage),s(!1))}function E(){m(!0),i.prefetch(h.dashboard);let e=g.current?.getBoundingClientRect();k({origin:e?{x:(e.left+e.width/2)/window.innerWidth,y:(e.top+e.height*.45)/window.innerHeight}:void 0,pattern:`burst`,themeKey:te}),_.current=window.setTimeout(()=>{i.push(h.dashboard),i.refresh()},ee.motion.celebration.joinNavigateDelay)}return(0,M.jsxs)(M.Fragment,{children:[(0,M.jsx)(u,{"aria-hidden":`true`,sx:D}),(0,M.jsx)(be,{maxWidth:`xs`,sx:L,children:(0,M.jsxs)(x,{spacing:2.5,sx:{minHeight:`100dvh`,py:2},children:[(0,M.jsxs)(u,{"data-testid":`ledger-invite-page-illustration-slot`,ref:g,sx:R,children:[p?null:(0,M.jsx)(j,{priority:!0,...C}),b?(0,M.jsx)(u,{hidden:!p,sx:p?I:void 0,children:(0,M.jsx)(j,{...P,alt:p?P.alt:``})}):null,(0,M.jsx)(re,{"aria-label":o(`ledgerUi.LedgerInvite.back`),component:w,href:e,sx:z,children:(0,M.jsx)(oe,{})})]}),(0,M.jsxs)(x,{spacing:1,sx:{textAlign:`center`},children:[(0,M.jsx)(c,{component:`h1`,variant:`h4`,sx:{fontWeight:800},children:o(y?`ledgerUi.LedgerInvite.expiredTitle`:v?`ledgerUi.LedgerInvite.joinedTitle`:`ledgerUi.LedgerInvite.inviteTitle`)}),(0,M.jsx)(c,{color:`textSecondary`,children:y?o(`ledgerUi.LedgerInvite.expiredDescription`):v?o(`ledgerUi.LedgerInvite.joinedDescription`):o(`ledgerUi.LedgerInvite.invitedBy`,{inviterName:t.inviterName??o(`ledgerUi.LedgerInvite.defaultInviter`)})})]}),!y&&t.ledgerName?(0,M.jsx)(ae,{sx:{p:2.25},children:(0,M.jsxs)(x,{spacing:1.75,children:[(0,M.jsxs)(x,{direction:`row`,spacing:1.2,sx:{alignItems:`center`},children:[(0,M.jsx)(u,{sx:B,children:(0,M.jsx)(Se,{})}),(0,M.jsx)(c,{variant:`h5`,sx:{fontWeight:800},children:t.ledgerName})]}),(0,M.jsx)(O,{role:t.inviteRole??`member`}),(0,M.jsx)(c,{color:`textSecondary`,variant:`body2`,children:F[t.inviteRole??`member`]}),S?(0,M.jsx)(de,{name:S}):null]})}):null,(0,M.jsx)(x,{spacing:1.25,sx:{mt:`auto`},children:y?(0,M.jsx)(f,{component:w,href:e,variant:`contained`,children:o(`ledgerUi.LedgerInvite.backToHome`)}):v?(0,M.jsx)(f,{component:w,href:h.dashboard,variant:`contained`,children:o(`ledgerUi.LedgerInvite.openLedger`)}):(0,M.jsxs)(x,{direction:`row`,spacing:1.25,children:[(0,M.jsx)(f,{component:w,href:e,sx:{flex:1},variant:`outlined`,children:o(`ledgerUi.LedgerInvite.cancel`)}),(0,M.jsx)(u,{component:`form`,onSubmit:T,sx:{flex:1},children:(0,M.jsx)(ne,{fullWidth:!0,pending:a,pendingLabel:o(`actionPending.join`),type:`submit`,variant:`contained`,children:o(`ledgerUi.LedgerInvite.join`)})})]})})]})}),(0,M.jsx)(ie,{description:l??void 0,onClose:()=>d(null),open:l!==null,title:o(`ledgerUi.LedgerInvite.joinFailed`)})]})}function j({alt:e,priority:t=!1,src:n}){return(0,M.jsx)(ge,{alt:e,fill:!0,loading:t?void 0:`eager`,priority:t,sizes:`(max-width: 600px) 100vw, 420px`,src:n,style:{objectFit:`cover`,objectPosition:`top right`}})}var M,N,P,F,I,L,R,z,B,Te=t((()=>{M=a(),E(),xe(),d(),p(),b(),s(),v(),S(),l(),_e(),T(),i(),N=e(n()),C(),g(),me(),Ce(),ue(),pe(),we(),y(),le(),ve(),ye(),m(),_(),P={alt:o(`ledgerUi.LedgerInvite.joinedAlt`),src:`/assets/ledger-invite/invite-joined.png`},F={admin:o(`ledgerUi.LedgerInvite.roleAdmin`),member:o(`ledgerUi.LedgerInvite.roleMember`),viewer:o(`ledgerUi.LedgerInvite.roleViewer`)},I={...fe,inset:0,position:`absolute`},L={px:{xs:1.5,sm:2}},R={borderRadius:`0 0 28px 28px`,minHeight:280,mt:{xs:-2,sm:-3},mx:{xs:-1.5,sm:-2},overflow:`hidden`,position:`relative`},z={"@media (hover: hover)":{"&:hover":{bgcolor:`rgba(255, 255, 255, 0.95)`}},bgcolor:`rgba(255, 255, 255, 0.85)`,boxShadow:2,color:`text.primary`,left:12,position:`absolute`,top:12},B={alignItems:`center`,bgcolor:`var(--user-theme-icon-badge-bg)`,borderRadius:`50%`,color:`var(--user-theme-icon-badge-color)`,display:`inline-flex`,flexShrink:0,height:44,justifyContent:`center`,width:44,"& .MuiSvgIcon-root":{fontSize:24}},A.__docgenInfo={description:``,methods:[],displayName:`LedgerInviteTemplate`,props:{exitHref:{required:!1,tsType:{name:`string`},description:``,defaultValue:{value:`routePaths.dashboard`,computed:!0}},preview:{required:!0,tsType:{name:`LedgerInvitePreview`},description:``},token:{required:!0,tsType:{name:`string`},description:``}}}})),V,H,U,W,G,K,q,J,Y,X,Z,Q,$;t((()=>{Te(),{userEvent:V,within:H}=__STORYBOOK_MODULE_TEST__,U={title:`Templates/Ledgers/LedgerInvite`,component:A,args:{preview:{inviteRole:`member`,inviterName:`淞文`,isPlaceholderBound:!1,ledgerName:`家庭账本`,placeholderDisplayName:null,status:`valid`},token:`storybook-invite-token`},parameters:{layout:`fullscreen`}},W={},G={name:`加入成功的庆祝`,beforeEach(){let e=window.fetch;return window.fetch=async()=>Response.json({ok:!0}),()=>{window.fetch=e}},play:async({canvasElement:e})=>{let t=H(e);await V.click(t.getByRole(`button`,{name:`加入账本`})),await t.findByRole(`img`,{name:`已经加入账本插图`})}},K={args:{preview:{inviteRole:`admin`,inviterName:`淞文`,isPlaceholderBound:!1,ledgerName:`家庭账本`,placeholderDisplayName:null,status:`valid`}}},q={args:{preview:{inviteRole:`viewer`,inviterName:`淞文`,isPlaceholderBound:!1,ledgerName:`家庭账本`,placeholderDisplayName:null,status:`valid`}}},J={args:{preview:{inviteRole:`member`,inviterName:`淞文`,isPlaceholderBound:!1,ledgerName:`家庭账本`,placeholderDisplayName:null,status:`already_member`}}},Y={args:{preview:{inviteRole:null,inviterName:null,isPlaceholderBound:!1,ledgerName:null,placeholderDisplayName:null,status:`invalid`}}},X={args:{preview:{inviteRole:null,inviterName:null,isPlaceholderBound:!1,ledgerName:null,placeholderDisplayName:null,status:`revoked`}}},Z={name:`绑定待邀请成员（以某人身份加入）`,args:{preview:{inviteRole:`member`,inviterName:`淞文`,isPlaceholderBound:!0,ledgerName:`家庭账本`,placeholderDisplayName:`奶奶`,status:`valid`}}},Q={...Z,name:`绑定待邀请成员（移动端）`,parameters:{layout:`fullscreen`,viewport:{defaultViewport:`mobile2`}}},W.parameters={...W.parameters,docs:{...W.parameters?.docs,source:{originalSource:`{}`,...W.parameters?.docs?.source}}},G.parameters={...G.parameters,docs:{...G.parameters?.docs,source:{originalSource:`{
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