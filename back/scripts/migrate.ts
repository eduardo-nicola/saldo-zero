import { createDataSource } from "@db/data-source.js";

const dataSource = createDataSource();

await dataSource.initialize();
try {
  const applied = await dataSource.runMigrations();
  console.log(
    applied.length
      ? `Migrações aplicadas: ${applied.map((m) => m.name).join(", ")}`
      : "Nenhuma migração pendente.",
  );
} finally {
  await dataSource.destroy();
}
