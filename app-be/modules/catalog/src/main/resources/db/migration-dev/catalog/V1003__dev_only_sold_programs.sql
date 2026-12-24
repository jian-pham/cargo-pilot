-- V1000 puts every program into both packages. In a new database that now finds those too that no package sells.
DELETE FROM package_program WHERE program_id IN (SELECT id FROM program WHERE NOT sold);
