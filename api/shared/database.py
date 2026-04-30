import os
import logging
import psycopg2

def get_db_connection():
    try:
        conn_str = os.environ["DB_CONNECTION_STRING"]
        return psycopg2.connect(conn_str)
    except Exception as e:
        logging.error(f"Database connection failed: {e}")
        return None
