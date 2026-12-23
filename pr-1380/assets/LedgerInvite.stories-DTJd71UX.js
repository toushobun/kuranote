import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{a as ee,r}from"./navigation-CkPdfyZ5.js";import{t as i}from"./jsx-runtime-Dwpk6tgA.js";import{n as a,t as o}from"./Typography-TqkYC-e7.js";import{n as s,t as c}from"./Box-B1nbfIRq.js";import{n as l,t as u}from"./Button-DjOcAAgO.js";import{n as d,t as te}from"./theme-D0PCu5US.js";import{a as f,d as p}from"./paths-Dna__iEm.js";import{o as ne}from"./user-DBaVdPQN.js";import{t as m}from"./userThemeTokens-DIeDsZsX.js";import{C as h,G as re,S as g,T as _,W as v,_ as y,p as ie,w as ae}from"./iframe-CUVs890e.js";import{n as b,t as x}from"./Stack-dP4jPzy-.js";import{n as S,t as oe}from"./SoftCard-HPv6c6FT.js";import{n as C,t as w}from"./link-Du4AGLbo.js";import{n as T,t as se}from"./ArrowBackRounded-DiXKMZqn.js";import{O as ce,k as le,t as ue}from"./ledger-DcKhcD6_.js";import{n as de,t as fe}from"./LedgerInviteIdentityNotice-B3AiOIgd.js";import{n as pe,r as me}from"./celebrationMotion-CIeTwNWN.js";import{n as he,t as ge}from"./clientMutation-CgY5cANt.js";import{n as _e,t as ve}from"./image-Cz5Ekawj.js";import{i as ye,n as be,r as E,t as xe}from"./fullViewportPageBackgroundSx-0lxNTeBg.js";import{n as Se,t as Ce}from"./HomeRounded-KXWNg6vF.js";import{n as D,t as O}from"./LedgerInviteRoleRow-DtKDEo6E.js";import{n as k,t as we}from"./launchCelebration-Dpzk5neM.js";function A({exitHref:e=p.dashboard,preview:t,token:n}){let r=ee(),[i,o]=(0,N.useState)(!1),[c,u]=(0,N.useState)(null),[d,f]=(0,N.useState)(!1),m=(0,N.useRef)(null),h=(0,N.useRef)(0);(0,N.useEffect)(()=>()=>window.clearTimeout(h.current),[]);let _=t.status===`already_member`,v=t.status===`invalid`||t.status===`revoked`||t.status===`accepted`,y=!v&&!_,x=y&&t.isPlaceholderBound?t.placeholderDisplayName:null,S=v?{alt:`邀请已失效插图`,src:`/assets/ledger-invite/invite-invalid.png`}:_?P:{alt:`邀请加入账本插图`,src:`/assets/kura-invite/invite_illustration.png`};async function w(e){if(e.preventDefault(),i)return;u(null),o(!0);let t=await ge({fallbackErrorMessage:le[ce.acceptFailed],init:{body:JSON.stringify({token:n}),headers:{"Content-Type":`application/json`},method:`POST`},networkErrorMessage:`加入账本失败，请检查网络后重试。`,onSuccess:T,url:`/api/ledger-invites/accept`});t.ok||(u(t.errorMessage),o(!1))}function T(){f(!0),r.prefetch(p.dashboard);let e=m.current?.getBoundingClientRect();k({origin:e?{x:(e.left+e.width/2)/window.innerWidth,y:(e.top+e.height*.45)/window.innerHeight}:void 0,pattern:`burst`,themeKey:ne}),h.current=window.setTimeout(()=>{r.push(p.dashboard),r.refresh()},te.motion.celebration.joinNavigateDelay)}return(0,M.jsxs)(M.Fragment,{children:[(0,M.jsx)(s,{"aria-hidden":`true`,sx:xe}),(0,M.jsx)(E,{maxWidth:`xs`,sx:L,children:(0,M.jsxs)(b,{spacing:2.5,sx:{minHeight:`100dvh`,py:2},children:[(0,M.jsxs)(s,{"data-testid":`ledger-invite-page-illustration-slot`,ref:m,sx:R,children:[d?null:(0,M.jsx)(j,{priority:!0,...S}),y?(0,M.jsx)(s,{hidden:!d,sx:d?I:void 0,children:(0,M.jsx)(j,{...P,alt:d?P.alt:``})}):null,(0,M.jsx)(re,{"aria-label":`返回`,component:C,href:e,sx:z,children:(0,M.jsx)(se,{})})]}),(0,M.jsxs)(b,{spacing:1,sx:{textAlign:`center`},children:[(0,M.jsx)(a,{component:`h1`,variant:`h4`,sx:{fontWeight:800},children:v?`邀请已失效`:_?`你已经加入该账本`:`邀请你加入账本`}),(0,M.jsx)(a,{color:`textSecondary`,children:v?`该邀请链接已经失效，请联系管理员重新发送邀请。`:_?`当前账号已经是该账本成员，无需再次加入。`:`${t.inviterName??`账本管理员`} 邀请你共同记录生活。`})]}),!v&&t.ledgerName?(0,M.jsx)(oe,{sx:{p:2.25},children:(0,M.jsxs)(b,{spacing:1.75,children:[(0,M.jsxs)(b,{direction:`row`,spacing:1.2,sx:{alignItems:`center`},children:[(0,M.jsx)(s,{sx:B,children:(0,M.jsx)(Ce,{})}),(0,M.jsx)(a,{variant:`h5`,sx:{fontWeight:800},children:t.ledgerName})]}),(0,M.jsx)(O,{role:t.inviteRole??`member`}),(0,M.jsx)(a,{color:`textSecondary`,variant:`body2`,children:F[t.inviteRole??`member`]}),x?(0,M.jsx)(fe,{name:x}):null]})}):null,(0,M.jsx)(b,{spacing:1.25,sx:{mt:`auto`},children:v?(0,M.jsx)(l,{component:C,href:e,variant:`contained`,children:`返回首页`}):_?(0,M.jsx)(l,{component:C,href:p.dashboard,variant:`contained`,children:`进入账本`}):(0,M.jsxs)(b,{direction:`row`,spacing:1.25,children:[(0,M.jsx)(l,{component:C,href:e,sx:{flex:1},variant:`outlined`,children:`取消`}),(0,M.jsx)(s,{component:`form`,onSubmit:w,sx:{flex:1},children:(0,M.jsx)(ae,{fullWidth:!0,pending:i,pendingLabel:g.join,type:`submit`,variant:`contained`,children:`加入账本`})})]})})]})}),(0,M.jsx)(ie,{description:c??void 0,onClose:()=>u(null),open:c!==null,title:`加入账本失败`})]})}function j({alt:e,priority:t=!1,src:n}){return(0,M.jsx)(_e,{alt:e,fill:!0,loading:t?void 0:`eager`,priority:t,sizes:`(max-width: 600px) 100vw, 420px`,src:n,style:{objectFit:`cover`,objectPosition:`top right`}})}var M,N,P,F,I,L,R,z,B,Te=t((()=>{M=i(),T(),Se(),c(),u(),_(),h(),v(),x(),o(),ve(),w(),r(),N=e(n()),S(),f(),he(),D(),de(),me(),we(),y(),ue(),ye(),be(),d(),m(),P={alt:`已经加入账本插图`,src:`/assets/ledger-invite/invite-joined.png`},F={admin:`加入后可管理账本、成员与基础设置，并共同记录数据。`,member:`加入后可共同查看和记录该账本的数据。`,viewer:`加入后可查看该账本的数据，但不能新增或修改记录。`},I={...pe,inset:0,position:`absolute`},L={px:{xs:1.5,sm:2}},R={borderRadius:`0 0 28px 28px`,minHeight:280,mt:{xs:-2,sm:-3},mx:{xs:-1.5,sm:-2},overflow:`hidden`,position:`relative`},z={"@media (hover: hover)":{"&:hover":{bgcolor:`rgba(255, 255, 255, 0.95)`}},bgcolor:`rgba(255, 255, 255, 0.85)`,boxShadow:2,color:`text.primary`,left:12,position:`absolute`,top:12},B={alignItems:`center`,bgcolor:`var(--user-theme-icon-badge-bg)`,borderRadius:`50%`,color:`var(--user-theme-icon-badge-color)`,display:`inline-flex`,flexShrink:0,height:44,justifyContent:`center`,width:44,"& .MuiSvgIcon-root":{fontSize:24}},A.__docgenInfo={description:``,methods:[],displayName:`LedgerInviteTemplate`,props:{exitHref:{required:!1,tsType:{name:`string`},description:``,defaultValue:{value:`routePaths.dashboard`,computed:!0}},preview:{required:!0,tsType:{name:`LedgerInvitePreview`},description:``},token:{required:!0,tsType:{name:`string`},description:``}}}})),V,H,U,W,G,K,q,J,Y,X,Z,Q,$;t((()=>{Te(),{userEvent:V,within:H}=__STORYBOOK_MODULE_TEST__,U={title:`Templates/Ledgers/LedgerInvite`,component:A,args:{preview:{inviteRole:`member`,inviterName:`淞文`,isPlaceholderBound:!1,ledgerName:`家庭账本`,placeholderDisplayName:null,status:`valid`},token:`storybook-invite-token`},parameters:{layout:`fullscreen`}},W={},G={name:`加入成功的庆祝`,beforeEach(){let e=window.fetch;return window.fetch=async()=>Response.json({ok:!0}),()=>{window.fetch=e}},play:async({canvasElement:e})=>{let t=H(e);await V.click(t.getByRole(`button`,{name:`加入账本`})),await t.findByRole(`img`,{name:`已经加入账本插图`})}},K={args:{preview:{inviteRole:`admin`,inviterName:`淞文`,isPlaceholderBound:!1,ledgerName:`家庭账本`,placeholderDisplayName:null,status:`valid`}}},q={args:{preview:{inviteRole:`viewer`,inviterName:`淞文`,isPlaceholderBound:!1,ledgerName:`家庭账本`,placeholderDisplayName:null,status:`valid`}}},J={args:{preview:{inviteRole:`member`,inviterName:`淞文`,isPlaceholderBound:!1,ledgerName:`家庭账本`,placeholderDisplayName:null,status:`already_member`}}},Y={args:{preview:{inviteRole:null,inviterName:null,isPlaceholderBound:!1,ledgerName:null,placeholderDisplayName:null,status:`invalid`}}},X={args:{preview:{inviteRole:null,inviterName:null,isPlaceholderBound:!1,ledgerName:null,placeholderDisplayName:null,status:`revoked`}}},Z={name:`绑定待邀请成员（以某人身份加入）`,args:{preview:{inviteRole:`member`,inviterName:`淞文`,isPlaceholderBound:!0,ledgerName:`家庭账本`,placeholderDisplayName:`奶奶`,status:`valid`}}},Q={...Z,name:`绑定待邀请成员（移动端）`,parameters:{layout:`fullscreen`,viewport:{defaultViewport:`mobile2`}}},W.parameters={...W.parameters,docs:{...W.parameters?.docs,source:{originalSource:`{}`,...W.parameters?.docs?.source}}},G.parameters={...G.parameters,docs:{...G.parameters?.docs,source:{originalSource:`{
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