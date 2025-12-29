-- Add _system folder type for internal notes like "Mi Contexto"
ALTER TYPE folder_type ADD VALUE IF NOT EXISTS '_system';
