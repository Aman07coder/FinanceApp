'use client'
import React, { useEffect, useState } from 'react'
import CreateBudget from './CreateBudget'
import { useUser } from '@clerk/nextjs'
import { listBudgets } from '../../actions';
import { toast } from 'sonner';
import BudgetItem from './BudgetItem'

function BudgetList() {
    const { user } = useUser();

    const [budgetList, setBudgetList] = useState([]);
    const [loading, setLoading] = useState(true); 

    useEffect(() => {
        if (user) {
            getBudgetList();
        }
    }, [user]);

    const getBudgetList = async () => {
        setLoading(true); 
        try {
            const result = await listBudgets();
            setBudgetList(result);
        } catch (error) {
            toast.error('Unable to load budgets.');
        } finally {
            setLoading(false); 
        }
    };

    return (
        <div className='mt-7'>
            <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2'>
                <CreateBudget refreshData={() => getBudgetList()} />
                {loading ? (
                    [1, 2, 3, 4, 5, 6, 7, 8].map((item, index) => (
                        <div
                            key={index}
                            className='w-full h-[145px] bg-slate-200 rounded-lg animate-pulse'
                        ></div>
                    ))
                ) : budgetList.length > 0 && (
                    budgetList.map((budgets, index) => (
                        <BudgetItem key={index} budgets={budgets} />
                    ))
                )}
            </div>
        </div>
    );
}

export default BudgetList;
