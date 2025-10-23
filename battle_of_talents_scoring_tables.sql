-- SQL Commands for Battle of Talents Scoring Tables

-- Create table for Battle of Talents Category A scores
CREATE TABLE battle_of_talents_category_a_scores (
    id SERIAL PRIMARY KEY,
    entry_number INTEGER NOT NULL,
    mastery_score DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    choreography_score DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    originality_score DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    stage_presence_score DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    overall_impact_score DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    total_score DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    judge_id INTEGER REFERENCES users(id),
    is_locked BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create table for Battle of Talents Category B scores
CREATE TABLE battle_of_talents_category_b_scores (
    id SERIAL PRIMARY KEY,
    entry_number INTEGER NOT NULL,
    mastery_score DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    choreography_score DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    originality_score DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    stage_presence_score DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    overall_impact_score DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    total_score DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    judge_id INTEGER REFERENCES users(id),
    is_locked BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX idx_battle_talents_a_entry ON battle_of_talents_category_a_scores(entry_number);
CREATE INDEX idx_battle_talents_a_judge ON battle_of_talents_category_a_scores(judge_id);
CREATE INDEX idx_battle_talents_b_entry ON battle_of_talents_category_b_scores(entry_number);
CREATE INDEX idx_battle_talents_b_judge ON battle_of_talents_category_b_scores(judge_id);

-- Function to calculate total score automatically for Battle of Talents
CREATE OR REPLACE FUNCTION calculate_battle_talents_total_score()
RETURNS TRIGGER AS $$
BEGIN
    -- Calculate total score based on weights
    NEW.total_score = (
        NEW.mastery_score * 0.30 +
        NEW.choreography_score * 0.30 +
        NEW.originality_score * 0.20 +
        NEW.stage_presence_score * 0.10 +
        NEW.overall_impact_score * 0.10
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers to automatically calculate total scores
CREATE TRIGGER calculate_battle_talents_a_total_score
    BEFORE INSERT OR UPDATE ON battle_of_talents_category_a_scores
    FOR EACH ROW
    EXECUTE FUNCTION calculate_battle_talents_total_score();

CREATE TRIGGER calculate_battle_talents_b_total_score
    BEFORE INSERT OR UPDATE ON battle_of_talents_category_b_scores
    FOR EACH ROW
    EXECUTE FUNCTION calculate_battle_talents_total_score();

-- Query to get Battle of Talents Category A results ordered by total score
SELECT 
    entry_number,
    mastery_score,
    choreography_score,
    originality_score,
    stage_presence_score,
    overall_impact_score,
    total_score,
    RANK() OVER (ORDER BY total_score DESC) as rank_position
FROM battle_of_talents_category_a_scores
ORDER BY total_score DESC;

-- Query to get Battle of Talents Category B results ordered by total score
SELECT 
    entry_number,
    mastery_score,
    choreography_score,
    originality_score,
    stage_presence_score,
    overall_impact_score,
    total_score,
    RANK() OVER (ORDER BY total_score DESC) as rank_position
FROM battle_of_talents_category_b_scores
ORDER BY total_score DESC;

-- Query to get all Battle of Talents scores with judge information
SELECT 
    'BATTLE OF TALENTS - CATEGORY A' as competition,
    bta.entry_number,
    bta.total_score,
    u.first_name,
    u.last_name as judge_name
FROM battle_of_talents_category_a_scores bta
JOIN users u ON bta.judge_id = u.id
UNION ALL
SELECT 
    'BATTLE OF TALENTS - CATEGORY B' as competition,
    btb.entry_number,
    btb.total_score,
    u.first_name,
    u.last_name as judge_name
FROM battle_of_talents_category_b_scores btb
JOIN users u ON btb.judge_id = u.id
ORDER BY competition, total_score DESC;
