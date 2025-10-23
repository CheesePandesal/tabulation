-- SQL Commands for MR.CASTECRIM and MS.CASTECRIM Scoring Tables

-- Create table for MR.CASTECRIM scores
CREATE TABLE mr_castecrim_coronation_scores (
    id SERIAL PRIMARY KEY,
    participant_number INTEGER NOT NULL,
    production_score DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    professional_wear_score DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    formal_wear_score DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    qa_score DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    beauty_score DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    total_score DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    judge_id INTEGER REFERENCES users(id),
    is_locked BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create table for MS.CASTECRIM scores
CREATE TABLE ms_castecrim_coronation_scores (
    id SERIAL PRIMARY KEY,
    participant_number INTEGER NOT NULL,
    production_score DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    professional_wear_score DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    formal_wear_score DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    qa_score DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    beauty_score DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    total_score DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    judge_id INTEGER REFERENCES users(id),
    is_locked BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX idx_mr_castecrim_coronation_participant ON mr_castecrim_coronation_scores(participant_number);
CREATE INDEX idx_mr_castecrim_coronation_judge ON mr_castecrim_coronation_scores(judge_id);
CREATE INDEX idx_ms_castecrim_coronation_participant ON ms_castecrim_coronation_scores(participant_number);
CREATE INDEX idx_ms_castecrim_coronation_judge ON ms_castecrim_coronation_scores(judge_id);

-- Function to calculate total score automatically
CREATE OR REPLACE FUNCTION calculate_total_score()
RETURNS TRIGGER AS $$
BEGIN
    -- Calculate total score based on weights
    NEW.total_score = (
        NEW.production_score * 0.25 +
        NEW.professional_wear_score * 0.15 +
        NEW.formal_wear_score * 0.20 +
        NEW.qa_score * 0.15 +
        NEW.beauty_score * 0.25
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers to automatically calculate total scores
CREATE TRIGGER calculate_mr_coronation_total_score
    BEFORE INSERT OR UPDATE ON mr_castecrim_coronation_scores
    FOR EACH ROW
    EXECUTE FUNCTION calculate_total_score();

CREATE TRIGGER calculate_ms_coronation_total_score
    BEFORE INSERT OR UPDATE ON ms_castecrim_coronation_scores
    FOR EACH ROW
    EXECUTE FUNCTION calculate_total_score();

-- Query to get MR.CASTECRIM results ordered by total score
SELECT 
    participant_number,
    production_score,
    professional_wear_score,
    formal_wear_score,
    qa_score,
    beauty_score,
    total_score,
    RANK() OVER (ORDER BY total_score DESC) as rank_position
FROM mr_castecrim_coronation_scores
ORDER BY total_score DESC;

-- Query to get MS.CASTECRIM results ordered by total score
SELECT 
    participant_number,
    production_score,
    professional_wear_score,
    formal_wear_score,
    qa_score,
    beauty_score,
    total_score,
    RANK() OVER (ORDER BY total_score DESC) as rank_position
FROM ms_castecrim_coronation_scores
ORDER BY total_score DESC;

-- Query to get all scores with judge information
SELECT 
    'MR.CASTECRIM' as competition,
    mcs.participant_number,
    mcs.total_score,
    u.first_name,
    u.last_name as judge_name
FROM mr_castecrim_coronation_scores mcs
JOIN users u ON mcs.judge_id = u.id
UNION ALL
SELECT 
    'MS.CASTECRIM' as competition,
    mscs.participant_number,
    mscs.total_score,
    u.first_name,
    u.last_name as judge_name
FROM ms_castecrim_coronation_scores mscs
JOIN users u ON mscs.judge_id = u.id
ORDER BY competition, total_score DESC;
