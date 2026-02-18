import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import DeliveryTracking from '../components/delivery/DeliveryTracking';
import axios from 'axios';

export default function PublicTracking(){
  const { token } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchPublicTrack = useCallback(async () => {
    try{
      const res = await axios.get(`http://localhost:8001/api/public/track/${token}`);
      if(res.data.success){
        setOrder(res.data.data.order);
      } else {
        setError('Tracking not available');
      }
    }catch(e){
      console.error(e);
      setError('Failed to fetch tracking info');
    }finally{
      setLoading(false);
    }
  }, [token]);

  useEffect(()=>{
    fetchPublicTrack();
  }, [fetchPublicTrack]);

  if(loading) return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  if(error) return <div className="p-6">{error}</div>;

  // Render DeliveryTracking by passing order id (component will fetch partner location publicly)
  return (
    <div className="max-w-4xl mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">Live Tracking</h1>
      <DeliveryTracking isPublic={true} publicToken={token} />
    </div>
  );
}
