import React from 'react';
import { Spin } from 'antd';
import { LoadingOutlined } from '@ant-design/icons';

const LoadingScreen = () => {
    return (
        <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100vh',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            background: '#0f0c29', // Fallback
            backgroundImage: 'linear-gradient(to right, #0f0c29, #302b63, #24243e)',
            zIndex: 9999,
        }}>
            <div style={{ textAlign: 'center' }}>
                <Spin indicator={<LoadingOutlined style={{ fontSize: 80, color: '#00d2ff' }} spin />} />
                <h2 style={{
                    marginTop: 30,
                    color: 'white',
                    fontFamily: "'Inter', sans-serif",
                    letterSpacing: '2px',
                    textTransform: 'uppercase',
                    fontSize: '1.2rem',
                    opacity: 0.8
                }}>
                    AROHA SYSTEM
                </h2>
            </div>
        </div>
    );
};

export default LoadingScreen;
