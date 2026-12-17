import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { ALL_VEHICLES, COLLECTION_VEHICLES, HERO_VEHICLE } from '@/data/cars';
import { CATEGORIES } from '@/data/categories';
import { ENVIRONMENT_PRESETS, resolveVehicleEnvironment } from '@/data/environments';
import {
  CategorySchema,
  EnvironmentConfigSchema,
  VehicleSpecSchema,
} from '@/data/schema';

const checkAssets = process.argv.includes('--check-assets');

function main() {
  const errors: string[] = [];

  // 1. Validate categories
  if (CATEGORIES.length !== 6) {
    errors.push(`Expected 6 categories, found ${CATEGORIES.length}.`);
  }
  const categorySlugs = new Set<string>();
  for (const cat of CATEGORIES) {
    const parsed = CategorySchema.safeParse(cat);
    if (!parsed.success) {
      errors.push(`Invalid category "${cat.slug}": ${parsed.error.message}`);
    }
    if (categorySlugs.has(cat.slug)) {
      errors.push(`Duplicate category slug: ${cat.slug}`);
    }
    categorySlugs.add(cat.slug);
  }

  // 2. Validate environment presets
  for (const [id, preset] of Object.entries(ENVIRONMENT_PRESETS)) {
    const parsed = EnvironmentConfigSchema.safeParse(preset);
    if (!parsed.success) {
      errors.push(`Invalid environment preset "${id}": ${parsed.error.message}`);
    }
    if (preset.id !== id) {
      errors.push(`Environment key "${id}" does not match preset.id "${preset.id}".`);
    }
  }

  // 3. Validate all vehicles (hero + collection)
  const seenIds = new Set<string>();
  const seenSlugs = new Set<string>();
  const collectionCountByCategory = new Map<string, number>();

  for (const vehicle of ALL_VEHICLES) {
    const parsed = VehicleSpecSchema.safeParse(vehicle);
    if (!parsed.success) {
      errors.push(`Invalid vehicle "${vehicle.slug}": ${parsed.error.message}`);
      continue;
    }

    if (seenIds.has(vehicle.id)) {
      errors.push(`Duplicate vehicle id: ${vehicle.id}`);
    }
    seenIds.add(vehicle.id);

    if (seenSlugs.has(vehicle.slug)) {
      errors.push(`Duplicate vehicle slug: ${vehicle.slug}`);
    }
    seenSlugs.add(vehicle.slug);

    if (!ENVIRONMENT_PRESETS[vehicle.environmentPresetId]) {
      errors.push(
        `Vehicle "${vehicle.slug}" references unknown environmentPresetId "${vehicle.environmentPresetId}".`
      );
    }

    const resolvedEnv = resolveVehicleEnvironment(
      vehicle.environmentPresetId,
      vehicle.environmentOverrides
    );
    const envCheck = EnvironmentConfigSchema.safeParse(resolvedEnv);
    if (!envCheck.success) {
      errors.push(
        `Resolved environment for "${vehicle.slug}" is invalid: ${envCheck.error.message}`
      );
    }

    if (vehicle.placement.inExplore) {
      collectionCountByCategory.set(
        vehicle.category,
        (collectionCountByCategory.get(vehicle.category) ?? 0) + 1
      );
    }

    if (checkAssets) {
      for (const [key, relPath] of Object.entries(vehicle.assets)) {
        if (!relPath || relPath.startsWith('http')) continue;
        const absPath = resolve(process.cwd(), 'public', relPath.replace(/^\//, ''));
        if (!existsSync(absPath)) {
          errors.push(`Missing local asset (${key}) for "${vehicle.slug}": ${absPath}`);
        }
      }
    }
  }

  // 4. Verify Hero vs Collection separation
  if (!HERO_VEHICLE.placement.isHero || HERO_VEHICLE.placement.inExplore) {
    errors.push('Hero vehicle must have isHero=true and inExplore=false.');
  }

  if (COLLECTION_VEHICLES.length < 36) {
    errors.push(
      `Expected at least 36 collection vehicles, found ${COLLECTION_VEHICLES.length}.`
    );
  }

  for (const cat of CATEGORIES) {
    const count = collectionCountByCategory.get(cat.slug) ?? 0;
    if (count < 6) {
      errors.push(`Category "${cat.slug}" has ${count} vehicles (expected >= 6).`);
    }
  }

  if (errors.length > 0) {
    console.error('\nCatalog validation failed:\n');
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log('BLUE LINE Catalog Validation Passed');
  console.log(`  Hero Vehicle: ${HERO_VEHICLE.manufacturer} ${HERO_VEHICLE.name} (${HERO_VEHICLE.slug})`);
  console.log(`  Collection Vehicles: ${COLLECTION_VEHICLES.length} across ${CATEGORIES.length} categories`);
  for (const cat of CATEGORIES) {
    console.log(`    • ${cat.name}: ${collectionCountByCategory.get(cat.slug) ?? 0}`);
  }
  console.log(`  Environment Presets: ${Object.keys(ENVIRONMENT_PRESETS).length}`);
  if (!checkAssets) {
    console.log('  Asset file existence check skipped (pass --check-assets once GLBs/plates are added).');
  }
}

main();
