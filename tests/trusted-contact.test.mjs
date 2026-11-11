import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizePhone, normalizeTrustedContact, contactTel } from '../src/utils/trustedContact.js'
import { normalizeProfile } from '../src/utils/profile.js'
import { onboardingReducer, createOnboardingState } from '../src/state/onboarding.js'

test('international and Chilean phone formats normalize safely without imposing a country', () => {
  for (const [raw, expected] of [['+56 9 1234 5678','+56912345678'],['9 1234-5678','912345678'],['+1 (202) 555-0198','+12025550198'],['0044 20 7946 0958','+442079460958'],['020 7946 0958','02079460958']]) assert.equal(normalizePhone(raw),expected)
  for (const raw of ['',null,{},'123','+0123456789','000000000','1234567890123456','+56abc912345678','tel:+56912345678','+56912345678;ext=4','1234567?x=1','1234567#','1234567*','12+345678','1234567\u0000']) assert.equal(normalizePhone(raw),null)
  assert.equal(contactTel({name:'Amiga',phone:'+56 (9) 1234-5678'}),'tel:+56912345678')
  assert.equal(contactTel({name:'Amiga',phone:'1234567;evil'}),null)
  assert.equal(normalizeTrustedContact({name:' ',phone:'12345678'}),null)
})

test('optional last step and contact edits preserve all other onboarding data', () => {
  let state={...createOnboardingState(),page:'personalization'}
  state=onboardingReducer(state,{type:'continuePersonalization'})
  state=onboardingReducer(state,{type:'continueWelcome'})
  assert.equal(state.page,'trusted-contact')
  const before=state
  state=onboardingReducer(state,{type:'trustedContact',value:{name:' Ana ',phone:'+56 9 1234 5678'}})
  assert.deepEqual(state.profile.trustedContact,{name:'Ana',phone:'+56912345678'})
  for(const key of ['answers','results','completed','consumption','onboarding']) assert.equal(state[key],before[key])
  state=onboardingReducer(state,{type:'completeOnboarding',completedAt:'2026-11-10T12:00:00Z'})
  assert.equal(state.page,'dashboard')
  state=onboardingReducer(state,{type:'trustedContact',value:null})
  assert.equal(state.profile.trustedContact,null)
  assert.equal(state.onboarding.completed,true)
  assert.equal(onboardingReducer(state,{type:'navigate',page:'trusted-contact'}).page,'dashboard')
  assert.equal(normalizeProfile({nickname:'Antiguo'}).trustedContact,null)
  let skip={...createOnboardingState(),page:'trusted-contact'}
  skip=onboardingReducer(skip,{type:'completeOnboarding',completedAt:'2026-11-10T12:00:00Z'})
  assert.equal(skip.page,'dashboard');assert.equal(skip.profile.trustedContact,null)
})
