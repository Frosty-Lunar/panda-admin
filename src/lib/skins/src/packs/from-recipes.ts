import type { SkinRecipe } from '../recipe/types';
/**
 * Built-in AI / factory recipes compiled to SkinPacks at module load.
 * 新毕设皮肤：加 recipes/{id}.ts → 在此 import + 加入 RECIPE_DOCUMENTS。
 * 官网主题：geek / mui / shadcn / … 编译后走 enrich*（classNames → chromeCss）。
 */
import type { SkinPack } from '../types';

import { compileSkinRecipe } from '../recipe/compile';
import { animeCuteRecipe } from '../recipes/anime-cute';
import { blossomRecipe } from '../recipes/blossom';
import { bootstrapRecipe } from '../recipes/bootstrap';
import { cartoonRecipe } from '../recipes/cartoon';
import { eduWarmRecipe } from '../recipes/edu-warm';
import { financeTrustRecipe } from '../recipes/finance-trust';
import { geekRecipe } from '../recipes/geek';
import { glassRecipe } from '../recipes/glass';
import { illustrationRecipe } from '../recipes/illustration';
import { larkRecipe } from '../recipes/lark';
import { medicalCleanRecipe } from '../recipes/medical-clean';
import { muiRecipe } from '../recipes/mui';
import { paperRecipe } from '../recipes/paper';
import { shadcnRecipe } from '../recipes/shadcn';
import { enrichGeekPack } from './enrich-geek';
import {
  enrichBootstrapPack,
  enrichCartoonPack,
  enrichGlassPack,
  enrichIllustrationPack,
  enrichLarkPack,
  enrichMuiPack,
  enrichShadcnPack,
} from './enrich-official';
import { enrichPaperPack } from './enrich-paper';

const RECIPE_DOCUMENTS: SkinRecipe[] = [
  geekRecipe,
  blossomRecipe,
  muiRecipe,
  shadcnRecipe,
  bootstrapRecipe,
  cartoonRecipe,
  illustrationRecipe,
  glassRecipe,
  larkRecipe,
  animeCuteRecipe,
  medicalCleanRecipe,
  financeTrustRecipe,
  eduWarmRecipe,
  paperRecipe,
];

function enrichOfficialRecipe(pack: SkinPack): SkinPack {
  switch (pack.id) {
    case 'bootstrap': {
      return enrichBootstrapPack(pack);
    }
    case 'cartoon': {
      return enrichCartoonPack(pack);
    }
    case 'geek': {
      return enrichGeekPack(pack);
    }
    case 'glass': {
      return enrichGlassPack(pack);
    }
    case 'illustration': {
      return enrichIllustrationPack(pack);
    }
    case 'lark': {
      return enrichLarkPack(pack);
    }
    case 'mui': {
      return enrichMuiPack(pack);
    }
    case 'shadcn': {
      return enrichShadcnPack(pack);
    }
    case 'paper': {
      return enrichPaperPack(pack);
    }
    default: {
      return pack;
    }
  }
}

function compileRecipePacks(): SkinPack[] {
  return RECIPE_DOCUMENTS.map((doc) => {
    const pack = compileSkinRecipe(doc);
    return enrichOfficialRecipe(pack);
  });
}

const recipePacks = compileRecipePacks();

export { compileRecipePacks, RECIPE_DOCUMENTS, recipePacks };
