-- Preliminary Scoring Tables
-- This file contains the SQL commands to create the preliminary scoring tables

-- Create table for MR.CASTECRIM Preliminary scores
CREATE TABLE IF NOT EXISTS mr_castecrim_preliminary_scores (
    id SERIAL PRIMARY KEY,
    participant_number INTEGER NOT NULL,
    judge_1_score DECIMAL(5,2) DEFAULT 0.00,
    judge_2_score DECIMAL(5,2) DEFAULT 0.00,
    judge_3_score DECIMAL(5,2) DEFAULT 0.00,
    judge_4_score DECIMAL(5,2) DEFAULT 0.00,
    judge_5_score DECIMAL(5,2) DEFAULT 0.00,
    average_score DECIMAL(5,2) DEFAULT 0.00,
    final_percentage DECIMAL(5,2) DEFAULT 0.00,
    is_locked BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(participant_number)
);

-- Create table for MS.CASTECRIM Preliminary scores
CREATE TABLE IF NOT EXISTS ms_castecrim_preliminary_scores (
    id SERIAL PRIMARY KEY,
    participant_number INTEGER NOT NULL,
    judge_1_score DECIMAL(5,2) DEFAULT 0.00,
    judge_2_score DECIMAL(5,2) DEFAULT 0.00,
    judge_3_score DECIMAL(5,2) DEFAULT 0.00,
    judge_4_score DECIMAL(5,2) DEFAULT 0.00,
    judge_5_score DECIMAL(5,2) DEFAULT 0.00,
    average_score DECIMAL(5,2) DEFAULT 0.00,
    final_percentage DECIMAL(5,2) DEFAULT 0.00,
    is_locked BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(participant_number)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_mr_preliminary_participant_number ON mr_castecrim_preliminary_scores(participant_number);
CREATE INDEX IF NOT EXISTS idx_mr_preliminary_is_locked ON mr_castecrim_preliminary_scores(is_locked);

CREATE INDEX IF NOT EXISTS idx_ms_preliminary_participant_number ON ms_castecrim_preliminary_scores(participant_number);
CREATE INDEX IF NOT EXISTS idx_ms_preliminary_is_locked ON ms_castecrim_preliminary_scores(is_locked);

-- Create functions to automatically update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_mr_preliminary_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION update_ms_preliminary_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers to automatically update updated_at
CREATE TRIGGER trigger_update_mr_preliminary_updated_at
    BEFORE UPDATE ON mr_castecrim_preliminary_scores
    FOR EACH ROW
    EXECUTE FUNCTION update_mr_preliminary_updated_at();

CREATE TRIGGER trigger_update_ms_preliminary_updated_at
    BEFORE UPDATE ON ms_castecrim_preliminary_scores
    FOR EACH ROW
    EXECUTE FUNCTION update_ms_preliminary_updated_at();

-- Comments for documentation
COMMENT ON TABLE mr_castecrim_preliminary_scores IS 'Stores preliminary scoring data for MR.CASTECRIM entries';
COMMENT ON TABLE ms_castecrim_preliminary_scores IS 'Stores preliminary scoring data for MS.CASTECRIM entries';
COMMENT ON COLUMN mr_castecrim_preliminary_scores.participant_number IS 'The participant number being scored (1-5)';
COMMENT ON COLUMN mr_castecrim_preliminary_scores.judge_1_score IS 'Score from Judge 1 (0-100)';
COMMENT ON COLUMN mr_castecrim_preliminary_scores.judge_2_score IS 'Score from Judge 2 (0-100)';
COMMENT ON COLUMN mr_castecrim_preliminary_scores.judge_3_score IS 'Score from Judge 3 (0-100)';
COMMENT ON COLUMN mr_castecrim_preliminary_scores.judge_4_score IS 'Score from Judge 4 (0-100)';
COMMENT ON COLUMN mr_castecrim_preliminary_scores.judge_5_score IS 'Score from Judge 5 (0-100)';
COMMENT ON COLUMN mr_castecrim_preliminary_scores.average_score IS 'Calculated average of all judge scores';
COMMENT ON COLUMN mr_castecrim_preliminary_scores.final_percentage IS 'Final percentage score (average * 0.5)';
COMMENT ON COLUMN mr_castecrim_preliminary_scores.is_locked IS 'Whether the scores have been finalized and locked';
