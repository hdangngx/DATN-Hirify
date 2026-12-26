import test from 'node:test'
import assert from 'node:assert/strict'
import { getBrandLogoAsset } from '../src/utils/brandLogo.js'

test('getBrandLogoAsset returns exact paths and intrinsic dimensions for all variants', () => {
  assert.deepEqual(getBrandLogoAsset(), {
    src: '/branding/hirify-logo.png',
    width: 700,
    height: 203,
    variant: 'full',
    tone: 'default',
  })

  assert.deepEqual(getBrandLogoAsset({ variant: 'full', tone: 'inverse' }), {
    src: '/branding/hirify-logo-light.png',
    width: 700,
    height: 203,
    variant: 'full',
    tone: 'inverse',
  })

  assert.deepEqual(getBrandLogoAsset({ variant: 'icon', tone: 'default' }), {
    src: '/branding/hirify-mark.png',
    width: 256,
    height: 256,
    variant: 'icon',
    tone: 'default',
  })

  assert.deepEqual(getBrandLogoAsset({ variant: 'icon', tone: 'inverse' }), {
    src: '/branding/hirify-mark-light.png',
    width: 256,
    height: 256,
    variant: 'icon',
    tone: 'inverse',
  })
})
