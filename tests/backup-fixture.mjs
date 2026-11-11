import { BACKUP_STORES } from '../src/state/backupSchema.js'
export function backupFixture(nickname='Perfil de prueba') {
  const createdAt='2026-02-03T12:30:00.000Z',stores=Object.fromEntries(BACKUP_STORES.map(name=>[name,[]]))
  stores.profile=[{id:'current',value:{nickname,gender:null,avatarId:'avatar_01',trustedContact:{name:'Contacto de prueba',phone:'+56912345678'}}}]
  stores.clinical=[{id:'current',value:{answers:{fagerstrom:{},richmond:{},readiness:{}},results:{fagerstrom:null,richmond:null},completed:{fagerstrom:false,richmond:false,readiness:false},readinessStage:null,readinessEvaluatedAt:null}}]
  stores.consumption=[{id:'current',value:{values:{daily:'10',price:'5000',packSize:'20',startYear:'2000',stopped:'no',quitDate:''},completed:true}}]
  stores.onboarding=[{id:'current',value:{completed:true,completedAt:createdAt,page:'dashboard',skipped:{process:false,consumption:false},readinessView:'situation'}}]
  stores.preferences=[{id:'current',value:{theme:'dark',darkStart:'21:00',darkEnd:'07:00',soundEnabled:false,volume:50,voiceId:null,autoTutorials:false}}]
  stores.metadata=[{id:'current',value:{profileCreatedAt:createdAt,trackingStartedOn:'2026-02-03'}},{id:'guided-tours',value:{'home-tour-v1':{id:'home-tour',version:1,status:'skipped',updatedAt:createdAt}}}]
  stores.referencePeriods=[{id:'initial_2026-02-03',validFrom:'2026-02-03',daily:10,price:5000,packSize:20}]
  stores.dailyRecords=[{date:'2026-02-03',total:2,mode:'daily_total',status:'confirmed',closed:true,confirmedAt:createdAt,updatedAt:createdAt,referenceId:'initial_2026-02-03',time:'12:15',trigger:'stress',triggerNote:'',emotionId:'calm',emotionScope:'daily_general'}]
  stores.educationProgress=[{id:'medical',version:1,policyId:'fixture-reviewed-policy',completedAt:createdAt}]
  stores.walletClaims=[{id:'policy:v1',status:'initialized',policy:'future-events-only',createdAt},...['onboarding','first-consumption-log','first-motive'].map(id=>({id:`reward:${id}`,status:'historical-no-credit',createdAt})),{id:'reward:education:medical',status:'granted',createdAt}]
  stores.walletTransactions=[{id:'reward:education:medical',type:'earn',amount:50,source:'module',concept:'Módulo principal',createdAt},{id:'purchase:numo-hat-01',type:'spend',amount:15,source:'numo-hat-01',concept:'Artículo de prueba',createdAt}]
  stores.walletPurchases=[{id:'numo-hat-01',transactionId:'purchase:numo-hat-01',price:15,createdAt}]
  stores.walletInventory=[{id:'numo-hat-01',acquiredAt:createdAt,equipped:true}]
  return {schemaVersion:1,databaseVersion:5,createdAt,stores,garden:{version:2,plants:[{id:'fixture-flower',text:'Un motivo privado de prueba',position:7,stage:4,variant:2,species:'sinumo-flower',createdAt,lastWateredAt:createdAt,firstWaterPending:false}]}}
}
