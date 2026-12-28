/* สร้าง stats/bkk-brand-logos.js จากไฟล์ .webp ในโฟลเดอร์นี้
   รัน:  node stats/img/brand-logos/build-logos-js.js

   ทำไมต้องฝังเป็น data URL: ผู้ใช้เปิดหน้าเว็บด้วย file:// บ่อย ซึ่ง fetch()/map.loadImage()
   ไฟล์ข้าง ๆ ไม่ได้ และรูปจาก file:// ทำให้ canvas "เปื้อน" จน map.addImage() อ่านพิกเซลไม่ได้
   data URL ผ่านทั้งสองกรณี

   ไฟล์ .webp ย่อมาแล้ว (ด้านยาวสุด 128 px) จากไฟล์ต้นฉบับบนเว็บทางการหรือไอคอนแอปทางการบน App Store
   อัปเดต: 28 ธ.ค. 2569 */
const fs = require("fs");
const path = require("path");

// key ตรงกับ p.b ใน bkk-brands-data.js
const SOURCES = {
  accor         : { site: "all.accor.com"             , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/a5/a1/b2/a5a1b2ea-bef8-5487-cf3e-54937d80a8c1/AppIcon-0-0-1x_U007epad-0-1-85-220.png/512x512bb.jpg", via: "appstore" },
  advice        : { site: "advice.co.th"              , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/2f/fe/a8/2ffea83d-5d97-8c81-d16f-d749e6269943/AppIcon-0-0-1x_U007emarketing-0-11-0-85-220.png/512x512bb.jpg", via: "appstore" },
  afteryou      : { site: "afteryoudessertcafe.com"   , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/06/ef/41/06ef4158-793b-8356-1484-774c4bccdd3a/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg", via: "appstore" },
  aion          : { site: "aionauto.com"              , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/90/bd/ff/90bdff0b-f984-4cbf-d1a7-2360d0df8b0f/AppIcon-0-0-1x_U007ephone-0-11-0-85-220.png/512x512bb.jpg", via: "appstore" },
  ais           : { site: "ais.th"                    , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/bb/0c/94/bb0c94eb-9c26-0537-21fa-a3f3c72dc0e5/AppIcon-prod-0-0-1x_U007emarketing-0-11-0-85-220.png/512x512bb.jpg", via: "appstore" },
  amazon        : { site: "cafe-amazon.com"           , src: "https://www.cafe-amazon.com/_next/static/media/amz-nav-logo.5520ca5d.png" },
  apple         : { site: "apple.com"                 , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/ce/06/3d/ce063d6e-134d-6810-9444-65724e9520f8/AppIcon-0-1x_U007epad-0-0-0-1-0-0-P3-85-220-0.png/512x512bb.jpg", via: "appstore" },
  arabica       : { site: "arabica.coffee"            , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/6f/4c/18/6f4c185f-453f-a407-1058-0cc62ef9daa0/AppIcon-0-0-1x_U007ephone-0-11-0-0-85-220.png/512x512bb.jpg", via: "appstore" },
  auntieannes   : { site: "auntieannes.co.th"         , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/dd/c5/b1/ddc5b16e-04a0-7855-5e1c-ff7256090fcb/AppIcon-0-0-1x_U007emarketing-0-11-0-85-220.png/512x512bb.jpg", via: "appstore" },
  autobacs      : { site: "autobacsthailand.com"      , src: "https://www.autobacs.com/fcon.png" },
  b2s           : { site: "b2s.co.th"                 , src: "https://www.b2s.co.th/app-ico.png" },
  baac          : { site: "baac.or.th"                , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/1d/49/5c/1d495c25-73c9-d7e6-3b13-405b7acbed4e/AppIcon-0-0-1x_U007emarketing-0-11-0-85-220.png/512x512bb.jpg", via: "appstore" },
  banana        : { site: "bnn.in.th"                 , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/ab/10/73/ab107312-1b96-10ee-bb25-01d0ffceef6a/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg", via: "appstore" },
  barbqplaza    : { site: "barbqplaza.com"            , src: "https://barbqplaza.com/wp-content/uploads/2026/12/bbqplaza-site-icon-2026-192x192.png" },
  bay           : { site: "krungsri.com"              , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/db/8a/15/db8a15ef-6d48-ba72-33f9-b01de739923e/AppIcons-0-0-1x_U007emarketing-0-4-0-85-220.png/512x512bb.jpg", via: "appstore" },
  bbl           : { site: "bangkokbank.com"           , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/df/ad/a5/dfada5c9-66c0-6bbd-2284-235122ebaf4f/AppIcon_Rel28-0-0-1x_U007ephone-0-1-0-85-220.png/512x512bb.jpg", via: "appstore" },
  beautrium     : { site: "thebeautrium.com"          , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/9f/b5/be/9fb5be79-9789-4158-d564-16298efd91c9/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg", via: "appstore" },
  bigc          : { site: "bigc.co.th"                , src: "https://www.bigc.co.th/images-v2/logo-bigc.svg" },
  blackcanyon   : { site: "blackcanyon.co.th"         , src: "https://www.google.com/s2/favicons?domain=blackcanyon.co.th&sz=256" },
  bonchon       : { site: "bonchonthailand.com"       , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/5d/34/c3/5d34c322-3b2d-1698-01df-e9b5d5488007/AppIcon-0-0-1x_U007emarketing-0-11-0-85-220.png/512x512bb.jpg", via: "appstore" },
  boonthavorn   : { site: "boonthavorn.com"           , src: "https://www.boonthavorn.com/local-static/icons/apple-touch-icon.png" },
  boots         : { site: "boots.co.th"               , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/f2/a1/65/f2a16596-c550-ef19-1f2e-26a2c9f68443/AppIcon-0-0-1x_U007emarketing-0-6-0-85-220.png/512x512bb.jpg", via: "appstore" },
  bquik         : { site: "b-quik.com"                , src: "https://www.b-quik.com/apple-touch-icon.png" },
  burgerking    : { site: "burgerking.co.th"          , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/6a/50/2f/6a502f35-2877-dadf-04e6-2a45bc4efc99/AppIcon-0-0-1x_U007emarketing-0-7-0-85-220.png/512x512bb.jpg", via: "appstore" },
  byd           : { site: "byd.com"                   , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/58/2d/37/582d3737-0c1c-9fbd-97d1-d5521c270109/AppIconByd-0-0-1x_U007emarketing-0-6-0-85-220.png/512x512bb.jpg", via: "appstore" },
  centara       : { site: "centarahotelsresorts.com"  , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/8b/3e/63/8b3e63ed-2d94-227a-606b-13375ad4f0f4/AppIcon-0-0-1x_U007epad-0-1-85-220.png/512x512bb.jpg", via: "appstore" },
  central       : { site: "central.co.th"             , src: "https://www.central.co.th/logo.svg" },
  changan       : { site: "changan.co.th"             , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/2d/c0/e8/2dc0e8c8-6c73-08fc-bd6c-3f0857b71e91/AppIcon-Changan-0-0-1x_U007ephone-0-1-0-85-220.png/512x512bb.jpg", via: "appstore" },
  chatramue     : { site: "chatramue.com"             , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/67/03/95/670395dd-ff3a-408f-9e41-bbd200b2f2fe/AppIcon-1x_U007ephone-0-1-0-85-220-0.jpeg/512x512bb.jpg", via: "appstore" },
  chesters      : { site: "chesters.co.th"            , src: "https://www.chesters.co.th/assets/images/chester-logo.png" },
  cimb          : { site: "cimbthai.com"              , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/eb/4a/a5/eb4aa570-6a82-1c74-ef28-1f4b5b0b12b2/AppIcon-0-0-1x_U007ephone-0-11-0-85-220.png/512x512bb.jpg", via: "appstore" },
  cjmore        : { site: "cjmore.co.th"              , src: "https://www.cjmore.co.th/img/logo.svg" },
  cockpit       : { site: "cockpit.co.th"             , src: "https://www.cockpit.co.th/assets/examples/cdnlogo_cockpit.svg" },
  dairyqueen    : { site: "dairyqueenthailand.com"    , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/ea/43/92/ea43925f-997a-6d14-a46c-01c7ff46fff2/AppIcon-0-0-1x_U007epad-0-1-0-85-220.png/512x512bb.jpg", via: "appstore" },
  decathlon     : { site: "decathlon.co.th"           , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/fc/4a/b1/fc4ab15a-ffb2-5f29-9533-cfbeb2a7fa14/AppIcon-0-0-1x_U007emarketing-0-11-0-85-220.png/512x512bb.jpg", via: "appstore" },
  deepal        : { site: "changan.co.th"             , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/9b/52/7f/9b527f40-fe8d-6a8a-46ef-9359077a41c3/AppIcon-0-0-1x_U007ephone-0-11-0-85-220.png/512x512bb.jpg", via: "appstore" },
  dohome        : { site: "dohome.co.th"              , src: "https://www.dohome.co.th/apple-icon.png" },
  donki         : { site: "dondondonki.com"           , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/01/8e/8b/018e8b2a-e85a-45ea-3195-c1cf9ad97fe3/AppIcon-0-0-1x_U007emarketing-0-11-0-85-220.png/512x512bb.jpg", via: "appstore" },
  dusit         : { site: "dusit.com"                 , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/7f/c8/53/7fc85375-6a9f-b167-f2fd-2082b7ce35df/AppIconDUSIT-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg", via: "appstore" },
  em            : { site: "emdistrict.com"            , src: "https://emdistrict.com/wp-content/uploads/2023/11/android-chrome-192x192-1.png" },
  eveandboy     : { site: "eveandboy.com"             , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/9f/1f/d7/9f1fd765-4a57-4466-cf25-88fb67ecaa1e/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg", via: "appstore" },
  fascino       : { site: "fascino.co.th"             , src: "https://www.fascino.co.th/assets/apple-touch-icon.png" },
  fashionisland : { site: "fashionisland.co.th"       , src: "https://www.fashionisland.co.th/wp-content/themes/fashion-island/img/logo.png" },
  fitnessfirst  : { site: "fitnessfirst.com"          , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/3f/72/6f/3f726f5c-86ee-2cf5-9f13-b787ff50b31c/AppIcon-0-0-1x_U007emarketing-0-7-0-0-85-220.png/512x512bb.jpg", via: "appstore" },
  flash         : { site: "flashexpress.co.th"        , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/65/d8/b6/65d8b622-6c60-7b7e-849a-7b95514748cc/AppIcon-th-0-0-1x_U007emarketing-0-6-0-85-220.png/512x512bb.jpg", via: "appstore" },
  foodland      : { site: "foodland.co.th"            , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/95/17/11/9517116a-2e88-9dae-915a-b83c3c683ff3/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg", via: "appstore" },
  freshmarket   : { site: "openstreetmap.org"         , src: "svg", via: "custom" },
  fuji          : { site: "fuji.co.th"                , src: "https://www.fuji.co.th/wp-content/uploads/2025/12/cropped-cropped-Fuji_Stroke-03Final-192x192.jpg" },
  futurepark    : { site: "futurepark.co.th"          , src: "https://www.futurepark.co.th/wp-content/uploads/2026/04/favicon-300x300.png" },
  ghb           : { site: "ghbank.co.th"              , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/f6/0a/b9/f60ab95d-20b5-94ff-0f0c-2fe1cbd26d40/AppIconProd-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg", via: "appstore" },
  globalhouse   : { site: "globalhouse.co.th"         , src: "https://globalhouse.co.th/images/logo.png" },
  gourmet       : { site: "gourmetmarketthailand.com" , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/88/bf/66/88bf660f-d478-9e80-4300-7201c524421a/AppIcon-0-0-1x_U007emarketing-0-7-0-85-220.png/512x512bb.jpg", via: "appstore" },
  gsb           : { site: "gsb.or.th"                 , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/a9/ba/de/a9bade49-4b15-9366-7acd-8ea165d12bb3/AppIcon-0-0-1x_U007emarketing-0-6-0-85-220.png/512x512bb.jpg", via: "appstore" },
  gwm           : { site: "gwm.co.th"                 , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/e2/73/46/e27346f6-b3a4-b79b-2717-9f08bb67117b/AppIcon-0-1x_U007emarketing-0-7-0-85-220-0.png/512x512bb.jpg", via: "appstore" },
  hilton        : { site: "hilton.com"                , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/7c/73/cb/7c73cb68-9028-2963-5f06-25ac115dce24/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg", via: "appstore" },
  hm            : { site: "th.hm.com"                 , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/19/5b/90/195b90a7-324d-be9d-b33d-e4e5006fe9d8/AppIcon-0-0-1x_U007epad-0-1-85-220.png/512x512bb.jpg", via: "appstore" },
  homepro       : { site: "homepro.co.th"             , src: "https://staticg.homepro.co.th/assets/images/icon/apple-touch-icon.png" },
  honda         : { site: "honda.co.th"               , src: "https://www.honda.co.th/_next/static/media/logo-honda-sq.3qjtamuj6vlpl.png" },
  hopinn        : { site: "hopinnhotel.com"           , src: "https://image-tc.galaxy.tf/wijpeg-3tbeq5uir0cmtgkrw701h2tw4/logo-white.jpg" },
  iconsiam      : { site: "iconsiam.com"              , src: "https://www.iconsiam.com/media/loading/logo.svg" },
  ikea          : { site: "ikea.com"                  , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/65/6c/95/656c95de-3573-5c97-dcde-6b792a571f21/AppIcon-0-0-1x_U007emarketing-0-11-0-85-220.png/512x512bb.jpg", via: "appstore" },
  index         : { site: "indexlivingmall.com"       , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/de/11/45/de114560-0fca-770f-38ab-25eb9e42e870/AppIcon-0-0-1x_U007epad-0-11-0-85-220.png/512x512bb.jpg", via: "appstore" },
  inthanin      : { site: "inthanincoffee.com"        , src: "https://www.inthanincoffee.com/assets/img/icon/logo-inthanin.svg" },
  isuzu         : { site: "isuzu-tis.com"             , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/f8/6e/6c/f86e6c28-400a-42dd-6d22-7d8bf7e090a5/prdAppIcon-0-0-1x_U007emarketing-0-11-0-85-220.png/512x512bb.jpg", via: "appstore" },
  jetts         : { site: "jetts.co.th"               , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/d8/56/2b/d8562be9-bca3-4cd8-d97f-586165546ffc/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg", via: "appstore" },
  jib           : { site: "jib.co.th"                 , src: "https://www.jib.co.th/web/public/apple-touch-icon.png" },
  jt            : { site: "jtexpress.co.th"           , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/e4/be/2a/e4be2afc-f9d9-4dfa-297d-8bacf957e80d/AppIcon-0-0-1x_U007ephone-0-1-85-220.png/512x512bb.jpg", via: "appstore" },
  kbank         : { site: "kasikornbank.com"          , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/d8/e1/a6/d8e1a60e-20a6-4b7a-d872-bcb5c936545d/AppIcon-1x_U007emarketing-0-7-0-sRGB-85-220-0.png/512x512bb.jpg", via: "appstore" },
  kex           : { site: "th.kex-express.com"        , src: "https://th.kex-express.com/images/favicon/android-icon-192x192.png" },
  kfc           : { site: "kfc.co.th"                 , src: "https://www.kfc.co.th/logo192.png" },
  koithe        : { site: "koithe.com"                , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/a7/c0/a5/a7c0a522-42a2-d1bb-c4bd-c0b873857e74/AppIcon-0-0-1x_U007emarketing-0-11-0-85-220.png/512x512bb.jpg", via: "appstore" },
  ktb           : { site: "krungthai.com"             , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/41/60/78/41607811-f8a7-2d52-54d8-e168384e321c/AppIcon-0-0-1x_U007emarketing-0-8-0-sRGB-85-220.png/512x512bb.jpg", via: "appstore" },
  lawson        : { site: "lawson108.com"             , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/f5/59/58/f55958ba-71dd-8216-e0dc-1dfe19175320/AppIcon-0-0-1x_U007ephone-0-1-0-0-85-220.png/512x512bb.jpg", via: "appstore" },
  lotus         : { site: "lotuss.com"                , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/92/1c/a8/921ca8bc-c916-47ca-361e-4422ca5002dd/AppIcon-0-0-1x_U007emarketing-0-6-0-85-220.png/512x512bb.jpg", via: "appstore" },
  lotusfresh    : { site: "lotuss.com"                , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/ad/dc/3f/addc3f74-4aec-b5a1-18c9-3c8c3404cd58/AppIcon-0-0-1x_U007emarketing-0-6-0-85-220.png/512x512bb.jpg", via: "appstore" },
  major         : { site: "majorcineplex.com"         , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/9c/6f/6f/9c6f6f45-084c-a471-673a-611945aacbd2/AppIcon-PROD-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg", via: "appstore" },
  makro         : { site: "makro.pro"                 , src: "https://www.makro.pro/favicon/apple-icon-180x180.png" },
  marriott      : { site: "marriott.com"              , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/65/a4/c2/65a4c269-4c0b-bc7e-3255-08b3761c3d6e/Bonvoy-0-0-1x_U007epad-0-0-0-1-0-0-sRGB-0-85-220.png/512x512bb.jpg", via: "appstore" },
  maxvalu       : { site: "aeonthailand.co.th"        , src: "https://www.mv-tokai.co.jp/wp/wp-content/uploads/fbrfg/apple-touch-icon.png" },
  mbk           : { site: "mbk-center.co.th"          , src: "https://www.mbk-center.co.th/img/favicon.png" },
  mcdonalds     : { site: "mcdonalds.co.th"           , src: "https://www.mcdonalds.co.th/assets/img/main-logo_b&w@2x.png" },
  mega          : { site: "megabangna.com"            , src: "https://www.megabangna.com/icon.svg" },
  megahome      : { site: "megahome.co.th"            , src: "https://static-hp.gumlet.io/assets/images/icon/MEGAICON.png" },
  mg            : { site: "mgcars.com"                , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/56/54/69/565469ef-3292-282b-5b4a-77a8de8572ea/AppIcon-0-0-1x_U007emarketing-0-6-0-85-220.png/512x512bb.jpg", via: "appstore" },
  minibigc      : { site: "bigc.co.th"                , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/81/19/92/811992bb-f572-34c3-62c6-01a614fd6fda/AppIcon-prod-0-0-1x_U007emarketing-0-11-0-85-220.png/512x512bb.jpg", via: "appstore" },
  misterdonut   : { site: "misterdonut.co.th"         , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/93/a9/b0/93a9b04e-05a7-7077-c024-eecd28a933a6/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg", via: "appstore" },
  mixue         : { site: "mixue.com"                 , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/c9/ab/0a/c9ab0a1e-58b1-c49b-d763-6990bf301446/AppIcon-0-0-1x_U007ephone-0-1-0-sRGB-85-220.png/512x512bb.jpg", via: "appstore" },
  mk            : { site: "mkrestaurant.com"          , src: "https://www.mkrestaurant.com/public/assets/img/icon/logo__mk.png" },
  moshimoshi    : { site: "moshimoshi.co.th"          , src: "https://www.moshimoshi.co.th/storage/home/logo-02.svg" },
  mrdiy         : { site: "mrdiy.com"                 , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/22/c7/90/22c79073-e1ba-f62d-0963-b888c904cbf5/AppIcon-0-0-1x_U007epad-0-1-85-220.png/512x512bb.jpg", via: "appstore" },
  muji          : { site: "muji.com"                  , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/00/bf/95/00bf9541-c7ea-e3d2-fd36-465f314a2426/muji-0-0-1x_U007ephone-0-1-0-sRGB-85-220.png/512x512bb.jpg", via: "appstore" },
  naiin         : { site: "naiin.com"                 , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/68/1c/43/681c435f-4ed4-0bee-a262-d0c06d218fca/AppIcon-0-0-1x_U007epad-0-1-0-85-220.png/512x512bb.jpg", via: "appstore" },
  nightmarket   : { site: "openstreetmap.org"         , src: "svg", via: "custom" },
  oishi         : { site: "oishifood.com"             , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/09/38/0d/09380d95-9472-a421-78c3-4b8f460b94f2/AppIcon-0-0-1x_U007emarketing-0-11-0-85-220.png/512x512bb.jpg", via: "appstore" },
  otteri        : { site: "otteriwashdry.com"         , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/17/7b/ac/177bac8b-01bc-0c26-e416-b89bb48f351b/AppIcon-0-0-1x_U007emarketing-0-11-0-85-220.png/512x512bb.jpg", via: "appstore" },
  pizzaco       : { site: "1112.com"                  , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/19/79/87/19798779-56dd-016e-793b-c0cef80c6a08/AppIcon-0-0-1x_U007emarketing-0-11-0-85-220.png/512x512bb.jpg", via: "appstore" },
  pizzahut      : { site: "pizzahut.co.th"            , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/9f/72/79/9f72792d-e125-07c3-4656-e8383bb28bb9/AppIcon-1x_U007emarketing-0-8-0-85-220-0.png/512x512bb.jpg", via: "appstore" },
  popmart       : { site: "popmart.com"               , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/0d/39/6c/0d396c38-e3d4-5bec-be42-6e0a985fcc89/AppIcon-0-0-1x_U007ephone-0-1-85-220.png/512x512bb.jpg", via: "appstore" },
  punthai       : { site: "punthaicoffee.com"         , src: "https://www.punthaicoffee.com/android-icon-192x192.png" },
  robinson      : { site: "robinson.co.th"            , src: "https://www.google.com/s2/favicons?domain=www.robinson.co.th&sz=128", via: "google" },
  samsung       : { site: "samsung.com"               , src: "https://upload.wikimedia.org/wikipedia/commons/thumb/6/61/Samsung_old_logo_before_year_2015.svg/330px-Samsung_old_logo_before_year_2015.svg.png", via: "wikimedia" },
  savedrug      : { site: "savedrug.co.th"            , src: "https://www.savedrug.co.th/imagespage/header/logo_save_drug.jpg" },
  sbdesign      : { site: "sbdesignsquare.com"        , src: "https://media.sbdesignsquare.com/media/logo/stores/2/Logo_header_newsb_1.png" },
  scb           : { site: "scb.co.th"                 , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/0f/99/ef/0f99ef93-1c29-01e9-2659-2c0016c95c10/AppIcon-0-0-1x_U007emarketing-0-3-0-85-220.png/512x512bb.jpg", via: "appstore" },
  seacon        : { site: "seaconsquare.com"          , src: "https://www.seaconsquare.com/media/images/logo/logo-seacon.svg" },
  seed          : { site: "se-ed.com"                 , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/ac/ed/ad/acedad41-3783-6c24-a89e-bd0886cefa48/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg", via: "appstore" },
  seven         : { site: "7eleven.co.th"             , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/8c/e9/92/8ce99224-7d5c-a903-a662-7092ac8a5618/AppIcon-0-0-1x_U007ephone-0-1-0-sRGB-85-220.png/512x512bb.jpg", via: "appstore" },
  sf            : { site: "sfcinema.com"              , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/d1/90/55/d19055cd-0030-7968-3f0c-e0586183eeee/AppIcon-1x_U007emarketing-0-8-0-85-220-0.png/512x512bb.jpg", via: "appstore" },
  shabushi      : { site: "oishifood.com"             , src: "https://www.oishifood.com/upload_file/restaurant/250624045725_AW_KV_shabushi_hi-res-EDIT_Profile_2025.png" },
  siam          : { site: "siampiwat.com"             , src: "https://www.siampiwat.com/images/favicon.svg" },
  sizzler       : { site: "sizzler.co.th"             , src: "https://www.sizzler.co.th/img/global/logo-sizzler-footer_2x.png" },
  snp           : { site: "snpfood.com"               , src: "https://www.snpfood.com/storage/content/logo-sp.jpg" },
  starbucks     : { site: "starbucks.co.th"           , src: "https://www.starbucks.co.th/media/starbucks_corporation_logo.png" },
  studio7       : { site: "studio7thailand.com"       , src: "https://www.studio7thailand.com/favicon-192.png" },
  subway        : { site: "subway.co.th"              , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/1b/21/d2/1b21d25e-a2d0-61d7-eaf3-8ba553792011/AppIconRelease-0-1x_U007ephone-0-1-85-220-0.png/512x512bb.jpg", via: "appstore" },
  sushiro       : { site: "sushiro.co.th"             , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/89/82/c3/8982c3da-5566-0327-6fbc-bc52c3daf0f7/AppIcon-PRD-TH-0-0-1x_U007emarketing-0-6-0-85-220.png/512x512bb.jpg", via: "appstore" },
  swensens      : { site: "swensens1112.com"          , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/e5/21/8e/e5218e68-8602-c5eb-8649-4ce659180bae/AppIcon-0-0-1x_U007emarketing-0-11-0-85-220.png/512x512bb.jpg", via: "appstore" },
  teenoi        : { site: "sukiteenoi.net"            , src: "https://sukiteenoi.net/wp-content/uploads/2026/12/cropped-suki-teenoi-site-icon-192x192.png" },
  terminal21    : { site: "terminal21.co.th"          , src: "https://www.terminal21.co.th/wp-content/uploads/2019/12/terminl_text_logo-main.png" },
  tesla         : { site: "tesla.com"                 , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/61/b7/b5/61b7b5a6-3fb1-6f41-dedb-5d85cdd9eb49/ProdAppIcon-0-0-1x_U007epad-0-1-0-0-85-220.png/512x512bb.jpg", via: "appstore" },
  thailandpost  : { site: "thailandpost.co.th"        , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/4b/63/a6/4b63a6fb-8a06-c1bf-5dfe-a9205e6d33f3/AppIcon-0-0-1x_U007emarketing-0-11-0-85-220.png/512x512bb.jpg", via: "appstore" },
  thaiwatsadu   : { site: "thaiwatsadu.com"           , src: "https://www.thaiwatsadu.com/icon.png" },
  themall       : { site: "themalllifestore.com"      , src: "https://themalllifestore.com/img/design/site-logo.svg" },
  tops          : { site: "tops.co.th"                , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/a0/2c/14/a02c14c6-89c0-9acd-5b22-41f2502e34b8/AppIcon-0-0-1x_U007epad-0-1-85-220.png/512x512bb.jpg", via: "appstore" },
  topsdaily     : { site: "topsdaily.tops.co.th"      , src: "https://topsdaily.tops.co.th/wp-content/uploads/2024/02/tops2-300x300.jpg" },
  toyota        : { site: "toyota.co.th"              , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/b9/89/7d/b9897d97-19ac-8a53-f127-faee72449835/AppIcon-0-0-1x_U007emarketing-0-8-0-sRGB-85-220.png/512x512bb.jpg", via: "appstore" },
  true          : { site: "true.th"                   , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/90/b9/ba/90b9ba7c-a644-18c9-db8a-acd7971c1b7b/AppIcon-1x_U007emarketing-0-11-0-85-220-0.png/512x512bb.jpg", via: "appstore" },
  ttb           : { site: "ttbbank.com"               , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/ad/01/c0/ad01c07b-27e0-7c27-d7d8-a4cc6290b4a2/AppIcon-0-0-1x_U007emarketing-0-8-0-sRGB-85-220.png/512x512bb.jpg", via: "appstore" },
  uniqlo        : { site: "uniqlo.com"                , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/4c/7b/a3/4c7ba3f4-9c8b-3539-0064-10b260d6c52d/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg", via: "appstore" },
  uob           : { site: "uob.co.th"                 , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/f3/d9/16/f3d91649-20bd-1be0-ffc7-99ed2b685af0/AppIcon-0-0-1x_U007emarketing-0-6-0-sRGB-85-220.png/512x512bb.jpg", via: "appstore" },
  villa         : { site: "villamarket.com"           , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/ea/54/27/ea542711-03df-a783-4f92-65de809a26e5/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg", via: "appstore" },
  virginactive  : { site: "virginactive.co.th"        , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/f2/59/7d/f2597db6-38ef-5a3d-c238-096735a0fa17/AppIcon-0-0-1x_U007emarketing-0-11-0-0-85-220.png/512x512bb.jpg", via: "appstore" },
  washxpress    : { site: "washxpress.co.th"          , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/ad/50/78/ad5078d0-db00-27b3-8567-8140d50f0594/AppIcon-prod-0-0-1x_U007emarketing-0-11-0-85-220.png/512x512bb.jpg", via: "appstore" },
  watsons       : { site: "watsons.co.th"             , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/d0/a4/0a/d0a40ab4-25bf-20c9-4820-6a8ef4eebde2/AppIcon-TH-2-0-0-1x_U007emarketing-0-11-0-85-220.png/512x512bb.jpg", via: "appstore" },
  yayoi         : { site: "yayoirestaurants.com"      , src: "https://www.yayoirestaurants.com/frontend/assets/images/favicon/apple-touch-icon-180x180.png" },
  zara          : { site: "zara.com"                  , src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/59/36/54/59365440-0e3f-9bb5-25c7-e420da04670a/AppIcon-0-0-1x_U007emarketing-0-0-0-8-0-0-sRGB-0-85-220.png/512x512bb.jpg", via: "appstore" }
};

// อ่านขนาดจากหัวไฟล์ WebP (VP8X = มีช่องโปร่งใส, VP8L = lossless, VP8 = lossy)
function webpSize(b) {
  const kind = b.toString("ascii", 12, 16);
  if (kind === "VP8X") return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
  if (kind === "VP8L") {
    const bits = b.readUInt32LE(21);
    return { w: 1 + (bits & 0x3fff), h: 1 + ((bits >> 14) & 0x3fff) };
  }
  if (kind === "VP8 ") return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
  throw new Error("ไม่รู้จักรูปแบบ WebP: " + kind);
}

const dir = __dirname;
const logos = {};
for (const key of Object.keys(SOURCES)) {
  const file = path.join(dir, key + ".webp");
  if (!fs.existsSync(file)) { console.warn("ไม่มีไฟล์", key); continue; }
  const b = fs.readFileSync(file);
  const s = webpSize(b);
  logos[key] = {
    w: s.w, h: s.h,
    site: SOURCES[key].site,
    via: SOURCES[key].via || "official",
    src: "data:image/webp;base64," + b.toString("base64")
  };
}

const out = path.join(dir, "..", "..", "bkk-brand-logos.js");
const body =
  "/* โลโก้แบรนด์สำหรับชั้น \"ห้างร้าน & แบรนด์ทั่วประเทศ\" ในหน้า กรุงเทพฯ ทะลุมิติ\n" +
  "   สร้างอัตโนมัติด้วย stats/img/brand-logos/build-logos-js.js — อย่าแก้ด้วยมือ\n" +
  "   ที่มา: ไฟล์โลโก้จากเว็บทางการและไอคอนแอปทางการบน App Store ของแต่ละแบรนด์\n" +
  "   โลโก้เป็นเครื่องหมายการค้าของเจ้าของแต่ละราย ใช้เพื่อบอกตำแหน่งสาขาบนแผนที่เท่านั้น\n" +
  "   อัปเดต: 28 ธ.ค. 2569 · " + Object.keys(logos).length + " แบรนด์ */\n" +
  "window.BKK_BRAND_LOGOS = " + JSON.stringify(logos) + ";\n";
fs.writeFileSync(out, body);
console.log("เขียน", out, Object.keys(logos).length, "แบรนด์", (body.length / 1024).toFixed(1) + " KB");
