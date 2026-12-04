import heroBotanicalShowcase from '../assets/images/hero_botanical_showcase_1796196369380.webp';
import heroBotanicalShowcaseSm from '../assets/images/hero_botanical_showcase_1796196369380_sm.webp';
import promoHerbalShampoo from '../assets/images/promo_herbal_shampoo_1796196370386.webp';
import promoHerbalShampooSm from '../assets/images/promo_herbal_shampoo_1796196370386_sm.webp';
import promoOrganicSoaps from '../assets/images/promo_organic_soaps_1796196368342.webp';
import promoOrganicSoapsSm from '../assets/images/promo_organic_soaps_1796196368342_sm.webp';
import brandCraftStudio from '../assets/images/brand_craft_studio_1796196371673.webp';
import brandCraftStudioSm from '../assets/images/brand_craft_studio_1796196371673_sm.webp';
import soapBrighteningSaffronCoffee from '../assets/images/soap_brightening_saffron_coffee_1796285647677.webp';
import soapBrighteningSaffronCoffeeSm from '../assets/images/soap_brightening_saffron_coffee_1796285647677_sm.webp';
import soapHerbalNeemAloe from '../assets/images/soap_herbal_neem_aloe_1796285648593.webp';
import soapHerbalNeemAloeSm from '../assets/images/soap_herbal_neem_aloe_1796285648593_sm.webp';
import soapCreamyMilkHoney from '../assets/images/soap_creamy_milk_honey_1796285649252.webp';
import soapCreamyMilkHoneySm from '../assets/images/soap_creamy_milk_honey_1796285649252_sm.webp';
import soapCharcoalClayDetox from '../assets/images/soap_charcoal_clay_detox_1796285649091.webp';
import soapCharcoalClayDetoxSm from '../assets/images/soap_charcoal_clay_detox_1796285649091_sm.webp';
import miracleHerbalHairOilDrops from '../assets/images/miracle_herbal_hair_oil_drops_1796285648319.webp';
import miracleHerbalHairOilDropsSm from '../assets/images/miracle_herbal_hair_oil_drops_1796285648319_sm.webp';
import miracleSkincareRosePearlSet from '../assets/images/miracle_skincare_rose_pearl_set_1796285648964.webp';
import miracleSkincareRosePearlSetSm from '../assets/images/miracle_skincare_rose_pearl_set_1796285648964_sm.webp';

export const STUDIO_VISUALS = {
  heroBotanicalShowcase,
  promoHerbalShampoo,
  promoOrganicSoaps,
  brandCraftStudio,
  soapBrighteningSaffronCoffee,
  soapHerbalNeemAloe,
  soapCreamyMilkHoney,
  soapCharcoalClayDetox,
  miracleHerbalHairOilDrops,
  miracleSkincareRosePearlSet,
};

export const STUDIO_VISUALS_SM = {
  heroBotanicalShowcase: heroBotanicalShowcaseSm,
  promoHerbalShampoo: promoHerbalShampooSm,
  promoOrganicSoaps: promoOrganicSoapsSm,
  brandCraftStudio: brandCraftStudioSm,
  soapBrighteningSaffronCoffee: soapBrighteningSaffronCoffeeSm,
  soapHerbalNeemAloe: soapHerbalNeemAloeSm,
  soapCreamyMilkHoney: soapCreamyMilkHoneySm,
  soapCharcoalClayDetox: soapCharcoalClayDetoxSm,
  miracleHerbalHairOilDrops: miracleHerbalHairOilDropsSm,
  miracleSkincareRosePearlSet: miracleSkincareRosePearlSetSm,
};

export const STUDIO_SRCSET_MAP: Record<string, string> = {
  [heroBotanicalShowcase]: `${heroBotanicalShowcaseSm} 600w, ${heroBotanicalShowcase} 960w`,
  [promoHerbalShampoo]: `${promoHerbalShampooSm} 360w, ${promoHerbalShampoo} 640w`,
  [promoOrganicSoaps]: `${promoOrganicSoapsSm} 360w, ${promoOrganicSoaps} 640w`,
  [brandCraftStudio]: `${brandCraftStudioSm} 400w, ${brandCraftStudio} 800w`,
  [soapBrighteningSaffronCoffee]: `${soapBrighteningSaffronCoffeeSm} 360w, ${soapBrighteningSaffronCoffee} 640w`,
  [soapHerbalNeemAloe]: `${soapHerbalNeemAloeSm} 360w, ${soapHerbalNeemAloe} 640w`,
  [soapCreamyMilkHoney]: `${soapCreamyMilkHoneySm} 360w, ${soapCreamyMilkHoney} 640w`,
  [soapCharcoalClayDetox]: `${soapCharcoalClayDetoxSm} 360w, ${soapCharcoalClayDetox} 640w`,
  [miracleHerbalHairOilDrops]: `${miracleHerbalHairOilDropsSm} 360w, ${miracleHerbalHairOilDrops} 640w`,
  [miracleSkincareRosePearlSet]: `${miracleSkincareRosePearlSetSm} 360w, ${miracleSkincareRosePearlSet} 640w`,
};

export const STUDIO_SM_BY_LG: Record<string, string> = {
  [heroBotanicalShowcase]: heroBotanicalShowcaseSm,
  [promoHerbalShampoo]: promoHerbalShampooSm,
  [promoOrganicSoaps]: promoOrganicSoapsSm,
  [brandCraftStudio]: brandCraftStudioSm,
  [soapBrighteningSaffronCoffee]: soapBrighteningSaffronCoffeeSm,
  [soapHerbalNeemAloe]: soapHerbalNeemAloeSm,
  [soapCreamyMilkHoney]: soapCreamyMilkHoneySm,
  [soapCharcoalClayDetox]: soapCharcoalClayDetoxSm,
  [miracleHerbalHairOilDrops]: miracleHerbalHairOilDropsSm,
  [miracleSkincareRosePearlSet]: miracleSkincareRosePearlSetSm,
};
