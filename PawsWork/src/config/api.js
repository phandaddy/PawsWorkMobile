// src/config/api.js
import AsyncStorage from '@react-native-async-storage/async-storage';

const DEFAULT_IP = '192.168.31.77'; // ← IP mặc định lần đầu

export const getAPIUrl = async () => {
    const ip = await AsyncStorage.getItem('serverIP') || DEFAULT_IP;
    return `http://${ip}:5003/api`;
};

export const getHeaders = async () => {
    const token = await AsyncStorage.getItem('token');
    return {
        'Content-Type':  'application/json',
        'Authorization': `Bearer ${token}`
    };
};