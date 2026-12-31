-- An order can be deleted, and what the accountant had to do about it goes with it.
ALTER TABLE demo_task
    DROP CONSTRAINT demo_task_order_id_fkey,
    ADD CONSTRAINT demo_task_order_id_fkey FOREIGN KEY (order_id) REFERENCES demo_order (id) ON DELETE CASCADE;
